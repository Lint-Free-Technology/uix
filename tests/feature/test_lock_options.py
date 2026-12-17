"""Options-flow coverage for UI locks and registered private lock files."""

from __future__ import annotations

import json
import os
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import requests
import websocket
import yaml
from ha_testcontainer.visual.scenario_runner import _write_config_file


def _step(ha, flow_id, data):
    result = ha.api("POST", f"config/config_entries/options/flow/{flow_id}", json=data)
    result.raise_for_status()
    return result.json()


def _open(ha, menu, action):
    entries = ha.api("GET", "config/config_entries/entry").json()
    entry_id = next(entry["entry_id"] for entry in entries if entry.get("domain") == "uix")
    result = ha.api("POST", "config/config_entries/options/flow", json={"handler": entry_id}).json()
    flow_id = result["flow_id"]
    _step(ha, flow_id, {"next_step_id": menu})
    return flow_id, _step(ha, flow_id, {"next_step_id": action})


def _create_lock(ha, name, config):
    flow_id, form = _open(ha, "lock_menu", "add_lock")
    assert form["step_id"] == "add_lock"
    result = _step(ha, flow_id, {"name": name, "config": config})
    assert result["type"] == "create_entry", result


def _delete_lock(ha, name):
    flow_id, form = _open(ha, "lock_menu", "delete_lock")
    assert form["step_id"] == "delete_lock"
    result = _step(ha, flow_id, {"name": name})
    assert result["type"] == "create_entry", result


def _register_file(ha, path):
    flow_id, form = _open(ha, "lock_file_menu", "register_lock_file")
    assert form["step_id"] == "register_lock_file"
    return _step(ha, flow_id, {"file_path": path})


def _deregister_file(ha, path):
    flow_id, form = _open(ha, "lock_file_menu", "deregister_lock_file")
    assert form["step_id"] == "deregister_lock_file"
    result = _step(ha, flow_id, {"file_path": path})
    assert result["type"] == "create_entry", result


def _status(client, name):
    return client._ws_call({"id": 1, "type": "uix/lock/status", "locks": [name]})


def _verify(client, name, password):
    return client._ws_call({"id": 1, "type": "uix/lock/verify", "locks": [name], "password": password})


def _connect_config(client):
    url = client.get_url().replace("http://", "ws://").replace("https://", "wss://") + "/api/websocket"
    ws = websocket.create_connection(url, timeout=15)
    try:
        assert json.loads(ws.recv())["type"] == "auth_required"
        ws.send(json.dumps({"type": "auth", "access_token": client.get_token()}))
        assert json.loads(ws.recv())["type"] == "auth_ok"
        ws.send(json.dumps({"id": 1, "type": "uix/connect"}))
        assert json.loads(ws.recv())["success"]
        return json.loads(ws.recv())["event"]["result"]
    finally:
        ws.close()


@contextmanager
def _config_file(ha, path, content):
    _write_config_file(ha, {"path": path, "content": content})
    try:
        yield
    finally:
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["rm", f"/config/{path}"]).exit_code == 0
        else:
            (Path(os.environ["HA_CONFIG_DIR"]) / path).unlink(missing_ok=True)


def test_ui_lock_create_edit_delete_and_secret_privacy(ha, ha_user_client):
    user = ha_user_client()
    name = f"uix_ui_lock_{uuid4().hex}"
    user_name = user._ws_call({"id": 1, "type": "auth/current_user"})["result"]["name"]
    config = {"users": [user_name], "code": "!secret uix_security_mock_secret"}
    created = False
    try:
        _create_lock(ha, name, config)
        created = True
        result = _status(user, name)
        assert result["success"] and result["result"]["state"] == "challenge"
        assert "uix-security-mock-secret-value" not in json.dumps(result)
        assert user_name not in json.dumps(result)
        assert _verify(user, name, "uix-security-mock-secret-value")["result"]["allowed"]
        public = _connect_config(user)
        assert "uix-security-mock-secret-value" not in json.dumps(public)
        assert name not in json.dumps(public)

        flow_id, form = _open(ha, "lock_menu", "edit_lock")
        assert form["step_id"] == "edit_lock"
        edit = _step(ha, flow_id, {"name": name})
        assert edit["step_id"] == "edit_lock_config"
        edited = _step(ha, flow_id, {"config": {"users": [user_name], "code": "new-mock-code"}})
        assert edited["type"] == "create_entry", edited
        assert _verify(user, name, "new-mock-code")["result"]["allowed"]

        denied = requests.post(user.get_url() + "/api/config/config_entries/options/flow",
                               headers={"Authorization": f"Bearer {user.get_token()}"},
                               json={"handler": "uix"}, timeout=10)
        assert denied.status_code in (401, 403)
    finally:
        if created:
            _delete_lock(ha, name)
    assert _status(user, name)["result"]["state"] == "invalid"


def test_registered_file_private_and_ui_lock_takes_precedence(ha, ha_user_client):
    user = ha_user_client()
    identifier = uuid4().hex
    name = f"uix_lock_{identifier}"
    lock_path = f"private_lock_{identifier}.yaml"
    broker_path = f"broker_include_{identifier}.yaml"
    file_config = yaml.safe_dump({"uix_locks": {name: {"code": "1234"}}})
    created = False
    registered = False
    with _config_file(ha, lock_path, file_config), _config_file(ha, broker_path, f"uix_broker: !include {lock_path}\n"):
        try:
            result = _register_file(ha, lock_path)
            assert result["type"] == "create_entry", result
            registered = True
            assert _status(user, name)["result"]["code_format"] == "number"
            assert _verify(user, name, "1234")["result"]["allowed"]
            response = ha._ws_call({"id": 1, "type": "uix/add_broker_file", "file_path": broker_path})
            assert not response["success"]
            assert "1234" not in json.dumps(response)

            _create_lock(ha, name, {"code": "ui-override"})
            created = True
            assert _status(user, name)["result"]["code_format"] == "text"
            assert _verify(user, name, "ui-override")["result"]["allowed"]
            _delete_lock(ha, name)
            created = False
            assert _status(user, name)["result"]["code_format"] == "number"
        finally:
            if created:
                _delete_lock(ha, name)
            if registered:
                _deregister_file(ha, lock_path)
    assert _status(user, name)["result"]["state"] == "invalid"


def test_registering_unknown_lock_file_reports_error(ha):
    flow_id, form = _open(ha, "lock_file_menu", "register_lock_file")
    assert form["step_id"] == "register_lock_file"
    result = _step(ha, flow_id, {"file_path": f"missing_{uuid4().hex}.yaml"})
    assert result["type"] == "form"
    assert result["errors"]["file_path"] == "lock_file_not_found"
    ha.api("DELETE", f"config/config_entries/options/flow/{flow_id}")


def test_ui_lock_rejects_reserved_id(ha):
    flow_id, form = _open(ha, "lock_menu", "add_lock")
    assert form["step_id"] == "add_lock"
    result = _step(ha, flow_id, {"name": "@allow", "config": {"code": "1234"}})
    assert result["type"] == "form"
    assert result["errors"]["name"] == "invalid_lock_name"
    ha.api("DELETE", f"config/config_entries/options/flow/{flow_id}")


def test_later_registered_lock_files_take_precedence(ha, ha_user_client):
    user = ha_user_client()
    identifier = uuid4().hex
    name = f"uix_ordered_lock_{identifier}"
    first = f"first_lock_{identifier}.yaml"
    second = f"second_lock_{identifier}.yaml"
    first_data = yaml.safe_dump({"uix_locks": {name: {"code": "1234"}}})
    second_data = yaml.safe_dump({"uix_locks": {name: {"code": "later-file"}}})
    with _config_file(ha, first, first_data), _config_file(ha, second, second_data):
        registered = []
        try:
            for path in (first, second):
                assert _register_file(ha, path)["type"] == "create_entry"
                registered.append(path)
            assert _status(user, name)["result"]["code_format"] == "text"
            assert _verify(user, name, "later-file")["result"]["allowed"]
            _deregister_file(ha, second)
            registered.remove(second)
            assert _status(user, name)["result"]["code_format"] == "number"
            assert _verify(user, name, "1234")["result"]["allowed"]
        finally:
            for path in reversed(registered):
                _deregister_file(ha, path)


def test_registered_lock_file_reload_uses_updated_content(ha, ha_user_client):
    user = ha_user_client()
    identifier = uuid4().hex
    name = f"uix_reload_lock_{identifier}"
    path = f"private_lock_{identifier}.yaml"
    original = yaml.safe_dump({"uix_locks": {name: {"code": "before"}}})
    with _config_file(ha, path, original):
        registered = False
        try:
            assert _register_file(ha, path)["type"] == "create_entry"
            registered = True
            assert _verify(user, name, "before")["result"]["allowed"]
            _write_config_file(ha, {"path": path, "content": yaml.safe_dump({"uix_locks": {name: {"code": "after"}}})})
            flow_id, result = _open(ha, "lock_file_menu", "reload_lock_files")
            assert result["type"] == "create_entry", result
            assert _verify(user, name, "after")["result"]["allowed"]
        finally:
            if registered:
                _deregister_file(ha, path)


def test_tools_lock_reload_is_admin_only_and_refreshes_subscribers(ha, ha_user_client):
    user = ha_user_client()
    name = f"uix_tools_lock_{uuid4().hex}"
    path = f"private_lock_{uuid4().hex}.yaml"
    initial = yaml.safe_dump({"uix_locks": {name: {"code": "1234"}}})
    with _config_file(ha, path, initial):
        assert _register_file(ha, path)["type"] == "create_entry"
        ws = None
        try:
            for kind in ("reload", "check"):
                response = user._ws_call({"id": 1, "type": f"uix/{kind}_lock_files"})
                assert not response["success"]
                assert response["error"]["code"] == "unauthorized"
            result = ha._ws_call({"id": 1, "type": "uix/check_lock_files"})
            assert result["success"] and not result["result"]["errors"]

            url = user.get_url().replace("http://", "ws://").replace("https://", "wss://") + "/api/websocket"
            ws = websocket.create_connection(url, timeout=15)
            assert json.loads(ws.recv())["type"] == "auth_required"
            ws.send(json.dumps({"type": "auth", "access_token": user.get_token()}))
            assert json.loads(ws.recv())["type"] == "auth_ok"
            ws.send(json.dumps({"id": 1, "type": "uix/lock/subscribe", "locks": [name]}))
            assert json.loads(ws.recv())["success"]

            _write_config_file(ha, {"path": path, "content": yaml.safe_dump({"uix_locks": {name: {"active": False}}})})
            assert ha._ws_call({"id": 1, "type": "uix/reload_lock_files"})["success"]
            assert json.loads(ws.recv())["type"] == "event"
            assert _status(user, name)["result"]["state"] == "allowed"

            _write_config_file(ha, {"path": path, "content": "invalid: ["})
            result = ha._ws_call({"id": 1, "type": "uix/check_lock_files"})
            assert {"file_path": path, "error_key": "lock_file_invalid"} in result["result"]["errors"]
        finally:
            if ws:
                ws.close()
            _deregister_file(ha, path)


def test_registering_absolute_lock_file_path(ha, ha_user_client):
    user = ha_user_client()
    identifier = uuid4().hex
    name = f"uix_absolute_lock_{identifier}"
    path = f"private_lock_{identifier}.yaml"
    absolute_path = f"/config/{path}"
    content = yaml.safe_dump({"uix_locks": {name: {"code": "1234"}}})
    with _config_file(ha, path, content):
        result = _register_file(ha, absolute_path)
        assert result["type"] == "create_entry", result
        try:
            assert _verify(user, name, "1234")["result"]["allowed"]
        finally:
            _deregister_file(ha, absolute_path)


def test_lock_file_cannot_already_be_a_broker_source(ha):
    identifier = uuid4().hex
    path = f"shared_broker_lock_{identifier}.yaml"
    content = yaml.safe_dump({"uix_broker": [], "uix_locks": {"example": {"code": "1234"}}})
    with _config_file(ha, path, content):
        response = ha._ws_call({"id": 1, "type": "uix/add_broker_file", "file_path": path})
        assert response["success"]
        try:
            result = _register_file(ha, path)
            assert result["type"] == "form"
            assert result["errors"]["file_path"] == "lock_file_public"
            ha.api("DELETE", f"config/config_entries/options/flow/{result['flow_id']}")
        finally:
            assert ha._ws_call({"id": 1, "type": "uix/remove_broker_file", "file_path": path})["success"]


def test_symlink_to_registered_lock_file_is_not_a_broker_include(ha):
    identifier = uuid4().hex
    lock_path = f"private_lock_{identifier}.yaml"
    alias = f"lock_alias_{identifier}.yaml"
    broker_path = f"broker_include_{identifier}.yaml"
    content = yaml.safe_dump({"uix_locks": {"example": {"code": "private-value"}}})
    with _config_file(ha, lock_path, content), _config_file(ha, broker_path, f"uix_broker: !include {alias}\n"):
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["ln", "-s", lock_path, f"/config/{alias}"]).exit_code == 0
        else:
            (Path(os.environ["HA_CONFIG_DIR"]) / alias).symlink_to(lock_path)
        try:
            assert _register_file(ha, lock_path)["type"] == "create_entry"
            try:
                response = ha._ws_call({"id": 1, "type": "uix/add_broker_file", "file_path": broker_path})
                assert not response["success"]
                assert "private-value" not in json.dumps(response)
            finally:
                _deregister_file(ha, lock_path)
        finally:
            if hasattr(ha, "get_wrapped_container"):
                assert ha.get_wrapped_container().exec_run(["rm", f"/config/{alias}"]).exit_code == 0
            else:
                (Path(os.environ["HA_CONFIG_DIR"]) / alias).unlink(missing_ok=True)


def test_ui_lock_edits_refresh_existing_overlay(ha, ha_page, ha_url, ha_lovelace_url_path):
    from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario

    name = f"uix_live_lock_{uuid4().hex}"
    scenario = {"id": "uix_live_ui_lock", "view_path": "uix-live-ui-lock", "card": {
        "type": "custom:uix-forge",
        "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", "secure_locks": name}]},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    _create_lock(ha, name, {"admins": True, "active": False, "code": "1234"})
    try:
        push_scenario(ha, ha_lovelace_url_path, scenario)
        goto_scenario(ha_page, ha_url, ha_lovelace_url_path, scenario["view_path"])
        overlay = ha_page.locator("[data-uix-forge-lock-id]").first
        overlay.wait_for(state="attached", timeout=10000)
        overlay.wait_for(state="hidden", timeout=10000)

        flow_id, _ = _open(ha, "lock_menu", "edit_lock")
        assert _step(ha, flow_id, {"name": name})["step_id"] == "edit_lock_config"
        assert _step(ha, flow_id, {"config": {"admins": True, "active": True, "code": "1234"}})["type"] == "create_entry"
        overlay.wait_for(state="visible", timeout=10000)

        flow_id, _ = _open(ha, "lock_menu", "edit_lock")
        assert _step(ha, flow_id, {"name": name})["step_id"] == "edit_lock_config"
        assert _step(ha, flow_id, {"config": {"admins": True, "active": False, "code": "1234"}})["type"] == "create_entry"
        overlay.wait_for(state="hidden", timeout=10000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
        _delete_lock(ha, name)

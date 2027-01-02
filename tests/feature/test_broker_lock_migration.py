"""Recovery behavior for older inline UIX Broker locks."""

from __future__ import annotations

import json
import os
import time
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import pytest
import websocket
import yaml
from ha_testcontainer.visual.scenario_runner import _write_config_file


@contextmanager
def _registered_broker_file(ha, directives, anchor="&home-assistant $ home-assistant-main $ ha-sidebar", listen=None, debug=False):
    path = f"uix_broker_migration_{uuid4().hex}.yaml"
    content = yaml.safe_dump({"uix_broker": [{"realm": "browser", "listen": listen or ["uix-broker-ready", "uix-update"],
                                               "anchor": anchor, "debug": debug,
                                               "directives": directives}]})
    _write_config_file(ha, {"path": path, "content": content})
    try:
        result = ha._ws_call({"id": 1, "type": "uix/add_broker_file", "file_path": path})
        assert result["success"], result
        try:
            yield path
        finally:
            assert ha._ws_call({"id": 1, "type": "uix/remove_broker_file", "file_path": path})["success"]
    finally:
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["rm", f"/config/{path}"]).exit_code == 0
        else:
            (Path(os.environ["HA_CONFIG_DIR"]) / path).unlink(missing_ok=True)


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


def _status(client, locks):
    return client._ws_call({"id": 1, "type": "uix/lock/status", "locks": locks})


@contextmanager
def _without_backend_lock_file(ha):
    backup = f".uix_locks_migration_backup_{uuid4().hex}"
    if hasattr(ha, "get_wrapped_container"):
        container = ha.get_wrapped_container()
        assert container.exec_run(["mv", "/config/uix_locks.yaml", f"/config/{backup}"]).exit_code == 0
        try:
            yield
        finally:
            assert container.exec_run(["mv", f"/config/{backup}", "/config/uix_locks.yaml"]).exit_code == 0
    else:
        config_dir = Path(os.environ["HA_CONFIG_DIR"])
        path = config_dir / "uix_locks.yaml"
        path.rename(config_dir / backup)
        try:
            yield
        finally:
            (config_dir / backup).rename(path)


def _open_broker_options(ha):
    entries = ha.api("GET", "config/config_entries/entry").json()
    entry_id = next(entry["entry_id"] for entry in entries if entry.get("domain") == "uix")
    start = ha.api("POST", "config/config_entries/options/flow", json={"handler": entry_id}).json()
    flow_id = start["flow_id"]
    step = ha.api("POST", f"config/config_entries/options/flow/{flow_id}",
                  json={"next_step_id": "broker_settings"}).json()
    assert step["step_id"] == "broker_settings"
    field = next(item for item in step["data_schema"] if item["name"] == "uix_broker")
    return flow_id, field["default"]["uix_broker"]


def _save_broker_options(ha, flow_id, interactions):
    response = ha.api("POST", f"config/config_entries/options/flow/{flow_id}",
                      json={"uix_broker": {"uix_broker": interactions}}).json()
    assert response["type"] == "create_entry", response


def test_frontend_broker_lock_is_preserved(ha, ha_user_client):
    marker = f"mock-code-{uuid4().hex}"
    directive_id = f"uix_lock_{uuid4().hex}"
    directive = {"type": "lock", "id": directive_id, "locks": [{"code": marker, "admins": True}]}
    with _registered_broker_file(ha, [directive]):
        config = _connect_config(ha_user_client())
        returned = next(d for i in config["uix_broker"] for d in i.get("directives", []) if d.get("id") == directive_id)
        assert returned["locks"] == directive["locks"]


def test_backend_broker_lock_is_preserved(ha, ha_user_client):
    directive_id = f"uix_lock_{uuid4().hex}"
    with _registered_broker_file(ha, [{"type": "lock", "id": directive_id, "secure_locks": "example"}]):
        config = _connect_config(ha_user_client())
        returned = next(d for i in config["uix_broker"] for d in i.get("directives", []) if d.get("id") == directive_id)
        assert returned["secure_locks"] == "example"


@pytest.mark.usefixtures("ha_lock_file")
def test_active_sidebar_profile_lock_is_present_on_load(ha, ha_page, ha_url):
    selector = "$ div.panels-list ha-list-nav.after-spacer slot ha-list-item-button#sidebar-profile"
    directives = [{"type": "lock", "anchor": selector, "secure_locks": "test_first",
                   "icon_position": {"top": -4, "left": 30}}]
    assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
    try:
        with _registered_broker_file(ha, directives, listen=["uix-broker-ready"], debug=True):
            messages = []
            ha_page.on("console", lambda message: messages.append(message.text))
            ha_page.goto(f"{ha_url}/home")
            overlay = ha_page.locator("ha-list-item-button#sidebar-profile [data-uix-broker-lock]").first
            overlay.wait_for(state="visible", timeout=15000)
            profile = ha_page.locator("ha-list-item-button#sidebar-profile").first
            assert profile.evaluate("el => getComputedStyle(el).overflowX") == "visible"
            assert profile.evaluate("el => getComputedStyle(el).overflowY") == "visible"
            original = profile.element_handle()
            with ha_page.expect_console_message(predicate=lambda message: "startup lock recovered" in message.text, timeout=15000):
                before = original.evaluate("""el => {
                  const replacement = el.cloneNode(true);
                  replacement.style.setProperty('overflow', 'clip', 'important');
                  const before = {value: replacement.style.getPropertyValue('overflow'), priority: replacement.style.getPropertyPriority('overflow')};
                  el.replaceWith(replacement);
                  return before;
                }""")
            assert before == {"value": "clip", "priority": "important"}
            assert original.evaluate("el => el.isConnected") is False
            overlay.wait_for(state="visible", timeout=15000)
            assert profile.evaluate("el => el.style.getPropertyValue('overflow')") == "visible"
            assert profile.evaluate("el => el.style.getPropertyPriority('overflow')") == ""
            assert profile.evaluate("el => getComputedStyle(el).overflowX") == "visible"
            assert profile.evaluate("el => getComputedStyle(el).overflowY") == "visible"
            assert any("startup lock detached; retrying anchor" in message for message in messages)
            assert any("startup lock recovered" in message for message in messages)
            assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
            overlay.wait_for(state="hidden", timeout=15000)
            assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
            overlay.wait_for(state="visible", timeout=15000)
        ha_page.wait_for_function("""() => {
          const el = document.querySelector('home-assistant')?.shadowRoot?.querySelector('home-assistant-main')
            ?.shadowRoot?.querySelector('ha-sidebar')?.shadowRoot?.querySelector('#sidebar-profile');
          return el?.style.getPropertyValue('overflow') === 'clip' && el.style.getPropertyPriority('overflow') === 'important';
        }""", timeout=15000)
    finally:
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})

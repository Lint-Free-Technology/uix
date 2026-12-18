"""Integration coverage for backend-only UIX lock decisions."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from uuid import uuid4

import pytest
import yaml
from ha_testcontainer.visual.scenario_runner import _write_config_file

pytestmark = pytest.mark.usefixtures("ha_lock_file")


def _call(client, kind, locks, **fields):
    if "code" in fields:
        fields["password"] = fields.pop("code")
    return client._ws_call({"id": 1, "type": f"uix/lock/{kind}", "locks": locks, **fields})


@pytest.fixture
def lock_config(ha):
    """Restore the disposable server's private file even when a test fails."""
    if hasattr(ha, "get_wrapped_container"):
        result = ha.get_wrapped_container().exec_run(["cat", "/config/uix_locks.yaml"])
        assert result.exit_code == 0
        original = result.output.decode()
    else:
        original = (Path(os.environ["HA_CONFIG_DIR"]) / "uix_locks.yaml").read_text()

    def replace(content):
        temporary = f"uix_locks_test_{uuid4().hex}.yaml"
        _write_config_file(ha, {"path": temporary, "content": content})
        if hasattr(ha, "get_wrapped_container"):
            result = ha.get_wrapped_container().exec_run(["mv", f"/config/{temporary}", "/config/uix_locks.yaml"])
            assert result.exit_code == 0
        else:
            config_dir = Path(os.environ["HA_CONFIG_DIR"])
            with (config_dir / temporary).open("rb") as stream:
                os.fsync(stream.fileno())
            (config_dir / temporary).replace(config_dir / "uix_locks.yaml")
            # The external server can be a Docker VM with a synchronized bind mount.
            time.sleep(0.1)

    def write(definitions):
        content = definitions if isinstance(definitions, str) else yaml.safe_dump({"uix_locks": definitions})
        replace(content)

    yield write
    replace(original)


def test_specific_lock_wins_and_codes_are_not_returned(ha, ha_user_client, lock_config):
    user = ha_user_client()
    current = user._ws_call({"id": 1, "type": "auth/current_user"})["result"]
    name = current["name"]
    lock_config({"general": {"code": "1234"}, "specific": {"users": [name], "code": "secret-pass"}})
    ids = ["general", "specific"]
    response = _call(user, "status", ids)
    assert response["success"] and response["result"]["state"] == "challenge"
    assert response["result"]["code_format"] == "text"
    assert "secret-pass" not in json.dumps(response)
    assert name not in json.dumps(response)
    assert _call(user, "verify", ids, code="secret-pass")["result"]["allowed"]


def test_fallbacks_and_invalid_policies_fail_closed(ha, ha_user_client, lock_config):
    user = ha_user_client()
    admin = ha._ws_call({"id": 1, "type": "auth/current_user"})["result"]["name"]
    lock_config({"inactive": {"active": False}, "other": {"users": [admin], "code": "1234"}})
    assert _call(user, "status", ["inactive"])["result"]["state"] == "allowed"
    assert _call(user, "status", ["other"])["result"]["state"] == "blocked"
    assert _call(user, "status", ["other", "@allow"])["result"]["state"] == "allowed"
    for ids in (["missing", "@allow"], ["@allow", "other"], ["other", "other"]):
        assert _call(user, "status", ids)["result"]["state"] == "invalid"
        assert _call(user, "verify", ids, code="1234")["result"] == {"allowed": False, "invalid": True}
    lock_config({"stale_name": {"users": [f"missing_{uuid4().hex}"], "code": "1234"}})
    assert _call(user, "status", ["stale_name", "@allow"])["result"]["state"] == "invalid"


def test_active_general_takes_precedence_over_inactive_specific(ha, ha_user_client, lock_config):
    user = ha_user_client()
    name = user._ws_call({"id": 1, "type": "auth/current_user"})["result"]["name"]
    lock_config({"inactive": {"users": [name], "active": False}, "general": {"code": "1234"}})
    response = _call(user, "status", ["inactive", "general"])
    assert response["result"]["state"] == "challenge"


def test_secret_tag_is_resolved_only_by_backend(ha_user_client, lock_config):
    user = ha_user_client()
    lock_config("uix_locks:\n  secret_lock:\n    code: !secret uix_security_mock_secret\n")
    response = _call(user, "status", ["secret_lock"])
    assert response["success"]
    assert "uix-security-mock-secret-value" not in json.dumps(response)
    assert _call(user, "verify", ["secret_lock"], code="uix-security-mock-secret-value")["result"]["allowed"]


@pytest.mark.parametrize("setting", [
    {"max_retries": 0}, {"retry_delay": "invalid"}, {"max_retries_delay": "invalid"},
])
def test_invalid_retry_policy_rejects_correct_and_incorrect_codes(ha_user_client, lock_config, setting):
    user = ha_user_client()
    lock_config({"invalid_retry": {"code": "1234", **setting}})
    assert _call(user, "status", ["invalid_retry"])["result"]["state"] == "invalid"
    for code in ("1234", "wrong"):
        assert _call(user, "verify", ["invalid_retry"], code=code)["result"] == {"allowed": False, "invalid": True}


def test_verification_returns_current_confirmation(ha_user_client, lock_config):
    user = ha_user_client()
    lock_config({"changing": {"code": "1234"}})
    assert _call(user, "status", ["changing"])["result"]["confirmation"] is False
    lock_config({"changing": {"code": "1234", "confirmation": "New confirmation"}})
    result = _call(user, "verify", ["changing"], code="1234")["result"]
    assert result["allowed"] and result["confirmation"] == "New confirmation"


def test_secret_tag_in_confirmation_is_not_exposed(ha_user_client, lock_config):
    user = ha_user_client()
    lock_config("uix_locks:\n  secret_lock:\n    confirmation:\n      text: !secret uix_security_mock_secret\n")
    response = _call(user, "status", ["secret_lock"])
    assert response["result"]["state"] == "invalid"
    assert "uix-security-mock-secret-value" not in json.dumps(response)


def test_invalid_verification_request_does_not_echo_password(ha_user_client):
    user = ha_user_client()
    marker = f"mock-password-{uuid4().hex}"
    response = user._ws_call({"id": 1, "type": "uix/lock/verify", "locks": ["test_pin"],
                              "password": marker, "browser_id": {}})
    assert not response["success"]
    assert marker not in json.dumps(response)


@pytest.mark.parametrize("kind", ["spark", "locked_action"])
def test_frontend_lock_definitions_are_preserved(ha, ha_user_client, kind):
    marker = f"mock-lock-code-{uuid4().hex}"
    name = f"uix_legacy_lock_{uuid4().hex}"
    legacy = [{"code": marker, "users": ["private-user"]}]
    config = ({"forge": {"sparks": [{"type": "lock", "locks": legacy}]}} if kind == "spark" else
              {"tap_action": {"uix": {"action": "locked_action", "data": {"locks": legacy}}}})
    try:
        assert ha._ws_call({"id": 1, "type": "uix/set_foundry", "name": name, "config": config})["success"]
        response = ha_user_client()._ws_call({"id": 1, "type": "uix/get_foundries"})
        assert response["success"]
        foundry = response["result"]["foundries"][name]
        sanitized = (foundry["forge"]["sparks"][0] if kind == "spark" else
                     foundry["tap_action"]["uix"]["data"])
        assert sanitized["locks"] == legacy
    finally:
        assert ha._ws_call({"id": 1, "type": "uix/delete_foundry", "name": name})["success"]


def test_admin_bypass_and_equal_specificity_use_list_order(ha, ha_user_client, lock_config):
    user = ha_user_client()
    lock_config({"first": {"code": "1234"}, "second": {"code": "letters"}})
    assert _call(ha, "status", ["first"])["result"]["state"] == "allowed"
    assert _call(user, "status", ["first", "second"])["result"]["code_format"] == "number"
    assert _call(user, "status", ["second", "first"])["result"]["code_format"] == "text"


def test_ambiguous_user_names_fail_closed(ha, ha_user_client, lock_config):
    user = ha_user_client()
    duplicate_name = f"uix_duplicate_{uuid4().hex}"
    created = []
    try:
        for _ in range(2):
            result = ha._ws_call({"id": 1, "type": "config/auth/create", "name": duplicate_name,
                                  "group_ids": ["system-users"]})
            assert result["success"]
            created.append(result["result"]["user"]["id"])
        lock_config({"ambiguous": {"users": [duplicate_name], "code": "1234"}})
        assert _call(user, "status", ["ambiguous", "@allow"])["result"]["state"] == "invalid"
        assert _call(ha, "status", ["ambiguous", "@allow"])["result"]["state"] == "invalid"
    finally:
        for user_id in created:
            assert ha._ws_call({"id": 1, "type": "config/auth/delete", "user_id": user_id})["success"]


def test_changed_lock_file_replaces_cached_definitions(ha_user_client, lock_config):
    user = ha_user_client()
    lock_config({"cached": {"code": "before"}})
    assert _call(user, "verify", ["cached"], code="before")["result"]["allowed"]
    lock_config({"cached": {"code": "after"}})
    assert _call(user, "verify", ["cached"], code="after")["result"]["allowed"]


def test_unrelated_type_lock_data_is_preserved(ha, ha_user_client):
    name = f"uix_unrelated_{uuid4().hex}"
    config = {"type": "lock", "locks": [{"label": "ordinary data"}]}
    try:
        assert ha._ws_call({"id": 1, "type": "uix/set_foundry", "name": name, "config": config})["success"]
        response = ha_user_client()._ws_call({"id": 1, "type": "uix/get_foundries"})
        assert response["result"]["foundries"][name] == config
    finally:
        assert ha._ws_call({"id": 1, "type": "uix/delete_foundry", "name": name})["success"]


def test_active_template_is_evaluated_on_each_status_request(ha, ha_user_client, lock_config):
    user = ha_user_client()
    lock_config({"conditional": {"code": "1234", "active": "{{ is_state('input_boolean.test_boolean', 'on') }}"}})
    try:
        assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
        response = _call(user, "status", ["conditional"])["result"]
        assert response["state"] == "allowed" and response["dynamic"] is True
        assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
        assert _call(user, "status", ["conditional"])["result"]["state"] == "challenge"
    finally:
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})


def test_retry_action_renders_authenticated_context(ha, ha_user_client, lock_config):
    user = ha_user_client()
    name = user._ws_call({"id": 1, "type": "auth/current_user"})["result"]["name"]
    notification_id = f"uix_lock_{uuid4().hex}"
    lock_id = f"test_{uuid4().hex}"
    lock_config({lock_id: {"code": "1234", "retry_action": {
        "action": "persistent_notification.create", "data": {"notification_id": notification_id,
        "title": "UIX test", "message": "{{ user.name }}:{{ retry }}:{{ browser_id }}"}}}})
    response = _call(user, "verify", [lock_id], code="wrong", browser_id="wall-tablet")
    assert response["success"], response.get("error")
    assert not response["result"]["allowed"]
    try:
        notification = None
        for _ in range(40):
            notifications = ha._ws_call({"id": 1, "type": "persistent_notification/get"})
            assert notifications["success"]
            notification = next((item for item in notifications["result"] if item["notification_id"] == notification_id), None)
            if notification:
                break
            time.sleep(0.05)
        assert notification is not None, "Backend retry action did not create the notification"
        assert notification["message"] == f"{name}:1:wall-tablet"
    finally:
        ha.api("POST", "services/persistent_notification/dismiss", json={"notification_id": notification_id})


def test_retries_are_shared_across_connections_and_run_backend_action(ha, ha_user_client, lock_config):
    user = ha_user_client()
    lock_id = f"test_{uuid4().hex}"
    lock_config({lock_id: {"code": "1234", "retry_delay": "1s", "max_retries": 2,
                           "max_retries_delay": "1s", "failed_action": {
                               "action": "input_boolean.turn_on", "target": {"entity_id": "input_boolean.test_boolean"}}}})
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    assert not _call(user, "verify", [lock_id], code="wrong")["result"]["allowed"]
    assert not _call(user, "verify", [lock_id], code="1234")["result"]["allowed"]
    time.sleep(1.1)
    assert not _call(user, "verify", [lock_id], code="wrong")["result"]["allowed"]
    assert ha.api("GET", "states/input_boolean.test_boolean").json()["state"] == "on"
    time.sleep(1.1)
    assert _call(user, "verify", [lock_id], code="1234")["result"]["allowed"]


def test_private_lock_file_cannot_be_included_in_foundry(ha):
    path = f"uix_security_{uuid4().hex}.yaml"
    _write_config_file(ha, {"path": path, "content": "uix_foundries: !include uix_locks.yaml\n"})
    try:
        response = ha._ws_call({"id": 1, "type": "uix/add_foundry_file", "file_path": path})
        assert not response["success"]
    finally:
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["rm", f"/config/{path}"]).exit_code == 0
        else:
            (Path(os.environ["HA_CONFIG_DIR"]) / path).unlink()


def test_symlink_to_private_lock_file_cannot_be_included(ha):
    identifier = uuid4().hex
    path = f"uix_security_{identifier}.yaml"
    alias = f"uix_lock_alias_{identifier}.yaml"
    if hasattr(ha, "get_wrapped_container"):
        assert ha.get_wrapped_container().exec_run(["ln", "-s", "uix_locks.yaml", f"/config/{alias}"]).exit_code == 0
    else:
        (Path(os.environ["HA_CONFIG_DIR"]) / alias).symlink_to("uix_locks.yaml")
    try:
        _write_config_file(ha, {"path": path, "content": f"uix_foundries: !include {alias}\n"})
        response = ha._ws_call({"id": 1, "type": "uix/add_foundry_file", "file_path": path})
        assert not response["success"]
    finally:
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["rm", f"/config/{path}", f"/config/{alias}"]).exit_code == 0
        else:
            config_dir = Path(os.environ["HA_CONFIG_DIR"])
            (config_dir / path).unlink(missing_ok=True)
            (config_dir / alias).unlink(missing_ok=True)

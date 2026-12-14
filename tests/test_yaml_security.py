"""Regression tests for UIX YAML tag handling and file includes."""

import ast
import json
import logging
import os
import threading
import time
from contextlib import contextmanager
from functools import partial
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest
import websocket
from ha_testcontainer.visual.scenario_runner import _write_config_file


def _call(client, command, **fields):
    return client._ws_call({"id": 1, "type": f"uix/{command}", **fields})


def _connect_config(client):
    ws_url = client.get_url().replace("http://", "ws://").replace("https://", "wss://") + "/api/websocket"
    ws = websocket.create_connection(ws_url, timeout=15)
    try:
        assert json.loads(ws.recv())["type"] == "auth_required"
        ws.send(json.dumps({"type": "auth", "access_token": client.get_token()}))
        assert json.loads(ws.recv())["type"] == "auth_ok"
        ws.send(json.dumps({"id": 1, "type": "uix/connect"}))
        assert json.loads(ws.recv())["success"]
        return json.loads(ws.recv())["event"]["result"]
    finally:
        ws.close()


def test_blocked_secret_is_reported_once_in_an_isolated_session(caplog):
    source = Path(__file__).resolve().parents[1] / "custom_components/uix/yaml_loader.py"
    tree = ast.parse(source.read_text())
    functions = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in {"report_blocked_secret", "_blocked_secret"}]
    calls = []
    hass = SimpleNamespace(data={}, config=SimpleNamespace(config_dir="/config"),
                           loop=SimpleNamespace(call_soon_threadsafe=lambda callback: callback()))
    registry = SimpleNamespace(async_create_issue=lambda *args, **kwargs: calls.append((args, kwargs)),
                               IssueSeverity=SimpleNamespace(WARNING="warning"))
    scope = {"_SECRET_WARNING_LOCK": threading.Lock(), "_SECRET_SCAN": threading.local(), "_LOGGER": logging.getLogger("uix-test"),
             "partial": partial, "ir": registry, "DOMAIN": "uix"}
    exec(compile(ast.Module(body=functions, type_ignores=[]), str(source), "exec"), scope)
    loader = SimpleNamespace(hass=hass, registered_file="/config/file.yaml")
    with caplog.at_level(logging.WARNING, logger="uix-test"):
        assert scope["_blocked_secret"](loader, None) is None
        scope["report_blocked_secret"](hass)
    assert len(calls) == 1
    assert calls[0][0][2] == "yaml_secret_exposure"
    assert len(caplog.records) == 1


def _wait_for_secret_repair(ha, present):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        response = ha._ws_call({"id": 1, "type": "repairs/list_issues"})
        assert response["success"]
        found = any(issue["domain"] == "uix" and issue["issue_id"] == "yaml_secret_exposure"
                    for issue in response["result"]["issues"])
        if found == present:
            return
        time.sleep(0.1)
    pytest.fail(f"Secret repair did not become {'present' if present else 'absent'}")


def _replace_config_file(ha, path, content):
    """Replace the file atomically so reloads never read a partial write."""
    temporary = f"uix_secret_update_{uuid4().hex}.yaml"
    _write_config_file(ha, {"path": temporary, "content": content})
    if hasattr(ha, "get_wrapped_container"):
        result = ha.get_wrapped_container().exec_run(["mv", f"/config/{temporary}", f"/config/{path}"])
        assert result.exit_code == 0
    else:
        config_dir = Path(os.environ["HA_CONFIG_DIR"])
        (config_dir / temporary).replace(config_dir / path)
        # Docker's synchronized bind mount may apply a host rename in stages.
        time.sleep(0.2)


@pytest.mark.parametrize("kind", ["foundry", "broker"])
def test_secret_repair_clears_and_reappears_on_reload(ha, kind):
    identifier = uuid4().hex
    path = f"uix_secret_reload_{identifier}.yaml"
    blocked = (f"uix_foundries:\n  test_{identifier}:\n    data: !secret test_secret\n" if kind == "foundry" else
               f"uix_broker:\n  - realm: browser\n    anchor: test_{identifier}\n    data: !secret test_secret\n")
    clean = blocked.replace("!secret test_secret", "safe")
    with _temporary_config_file(ha, path, blocked):
        try:
            assert _call(ha, f"add_{kind}_file", file_path=path)["success"]
            assert _call(ha, f"reload_{kind}_files")["success"]
            _wait_for_secret_repair(ha, True)
            _replace_config_file(ha, path, clean)
            assert _call(ha, f"reload_{kind}_files")["success"]
            _wait_for_secret_repair(ha, False)
            _replace_config_file(ha, path, blocked)
            assert _call(ha, f"reload_{kind}_files")["success"]
            _wait_for_secret_repair(ha, True)
        finally:
            assert _call(ha, f"remove_{kind}_file", file_path=path)["success"]


def test_secret_repair_kept_until_both_sources_are_clean(ha):
    identifier = uuid4().hex
    broker_path = f"uix_secret_broker_{identifier}.yaml"
    foundry_path = f"uix_secret_foundry_{identifier}.yaml"
    broker = f"uix_broker:\n  - realm: browser\n    anchor: test_{identifier}\n    data: !secret test_secret\n"
    foundry = f"uix_foundries:\n  test_{identifier}:\n    data: !secret test_secret\n"
    with _temporary_config_file(ha, broker_path, broker), _temporary_config_file(ha, foundry_path, foundry):
        try:
            assert _call(ha, "add_broker_file", file_path=broker_path)["success"]
            assert _call(ha, "add_foundry_file", file_path=foundry_path)["success"]
            _wait_for_secret_repair(ha, True)
            _replace_config_file(ha, broker_path, broker.replace("!secret test_secret", "safe"))
            assert _call(ha, "reload_broker_files")["success"]
            time.sleep(0.3)
            _wait_for_secret_repair(ha, True)
            _replace_config_file(ha, foundry_path, foundry.replace("!secret test_secret", "safe"))
            assert _call(ha, "reload_foundry_files")["success"]
            _wait_for_secret_repair(ha, False)
        finally:
            assert _call(ha, "remove_broker_file", file_path=broker_path)["success"]
            assert _call(ha, "remove_foundry_file", file_path=foundry_path)["success"]


def test_secret_repair_clears_after_ui_foundry_update(ha):
    name = f"uix_secret_ui_{uuid4().hex}"
    try:
        assert _call(ha, "set_foundry", name=name, config={"data": "!secret test_secret"})["success"]
        _wait_for_secret_repair(ha, True)
        assert _call(ha, "set_foundry", name=name, config={"data": "safe"})["success"]
        _wait_for_secret_repair(ha, False)
    finally:
        assert _call(ha, "delete_foundry", name=name)["success"]


def test_secret_repair_is_retained_when_a_file_cannot_be_checked(ha):
    identifier = uuid4().hex
    path = f"uix_secret_invalid_{identifier}.yaml"
    blocked = f"uix_foundries:\n  test_{identifier}:\n    data: !secret test_secret\n"
    with _temporary_config_file(ha, path, blocked):
        try:
            assert _call(ha, "add_foundry_file", file_path=path)["success"]
            _wait_for_secret_repair(ha, True)
            _replace_config_file(ha, path, "uix_foundries: [invalid\n")
            assert _call(ha, "reload_foundry_files")["success"]
            time.sleep(0.3)
            _wait_for_secret_repair(ha, True)
            _replace_config_file(ha, path, f"uix_foundries:\n  test_{identifier}:\n    data: safe\n")
            assert _call(ha, "reload_foundry_files")["success"]
            _wait_for_secret_repair(ha, False)
        finally:
            assert _call(ha, "remove_foundry_file", file_path=path)["success"]


@contextmanager
def _temporary_config_file(ha, path, content):
    _write_config_file(ha, {"path": path, "content": content})
    try:
        yield
    finally:
        if hasattr(ha, "get_wrapped_container"):
            result = ha.get_wrapped_container().exec_run(["rm", f"/config/{path}"])
            assert result.exit_code == 0, "Could not remove temporary test file"
        else:
            config_dir = os.environ.get("HA_CONFIG_DIR")
            if not config_dir:
                raise RuntimeError("HA_CONFIG_DIR is required to remove the temporary test file")
            (Path(config_dir) / path).unlink()


@pytest.mark.parametrize(
    ("tag", "mock_value"),
    [
        ("!secret uix_security_mock_secret", "uix-security-mock-secret-value"),
        ("!env_var UIX_SECURITY_MISSING_ENV uix-security-mock-env-default", "uix-security-mock-env-default"),
    ],
    ids=["secret", "env-var-default"],
)
def test_admin_foundry_does_not_expose_yaml_values_to_user(ha, ha_user_client, tag, mock_value):
    """Reading an admin-created foundry must not disclose expanded YAML values."""
    name = f"uix_security_{uuid4().hex}"
    try:
        assert _call(ha, "set_foundry", name=name, config={"data": tag})["success"]
        response = _call(ha_user_client(), "get_foundries")
        assert response["success"]
        exposed = mock_value in json.dumps(response["result"])
        assert not exposed, "A YAML value was exposed to a non-admin"
    finally:
        assert _call(ha, "delete_foundry", name=name)["success"]


def test_admin_foundry_does_not_expose_server_environment_to_user(ha, ha_user_client):
    """A real server environment variable must not be expanded for a client."""
    name = f"uix_security_{uuid4().hex}"
    tag = "!env_var PATH"
    try:
        assert _call(ha, "set_foundry", name=name, config={"data": tag})["success"]
        response = _call(ha_user_client(), "get_foundries")
        assert response["success"]
        foundry = response["result"]["foundries"].get(name, {})
        safe_value = foundry.get("data") in (None, tag)
        assert safe_value, "A server environment variable was expanded"
    finally:
        assert _call(ha, "delete_foundry", name=name)["success"]


@pytest.mark.parametrize("tag", ["!secret uix_security_mock_secret", "!env_var PATH"])
@pytest.mark.parametrize("field", ["code", "pin"])
def test_blocked_ui_lock_credential_stays_invalid(ha, ha_user_client, tag, field):
    name = f"uix_security_{uuid4().hex}"
    config = {"forge": {"sparks": [{"type": "lock", "locks": [{field: tag, "admins": True}]}]}}
    try:
        assert _call(ha, "set_foundry", name=name, config=config)["success"]
        result = _call(ha_user_client(), "get_foundries")["result"]["foundries"][name]
        assert result["forge"]["sparks"][0]["locks"][0][field] is None
    finally:
        assert _call(ha, "delete_foundry", name=name)["success"]


def test_admin_foundry_does_not_expose_included_storage_to_user(ha, ha_user_client):
    """An admin-created tag must not expose a mock private file to a non-admin."""
    identifier = uuid4().hex
    name = f"uix_security_{identifier}"
    path = f".storage/uix_security_{identifier}.yaml"
    mock_token = f"mock-token-{identifier}"
    with _temporary_config_file(ha, path, f"token: {mock_token}\n"):
        try:
            assert _call(ha, "set_foundry", name=name, config={"data": f"!include {path}"})["success"]
            response = _call(ha_user_client(), "get_foundries")
            assert response["success"]
            exposed = mock_token in json.dumps(response["result"])
            assert not exposed, "Mock storage data was exposed to a non-admin"
        finally:
            assert _call(ha, "delete_foundry", name=name)["success"]


@pytest.mark.parametrize("kind", ["foundry", "broker"])
def test_user_can_read_registered_yaml_with_subfolder_include(ha, ha_user_client, kind):
    """A non-admin can use configuration included by an admin-registered file."""
    identifier = uuid4().hex
    parent_path = f"uix_security_{identifier}.yaml"
    child_path = f"uix/uix_security_{identifier}.yaml"
    name = f"uix_security_{identifier}"
    if kind == "foundry":
        parent_content = f"uix_foundries: !include {child_path}\n"
        child_content = f"{name}:\n  element:\n    type: tile\n"
        expected = {"element": {"type": "tile"}}
    else:
        parent_content = f"uix_broker: !include {child_path}\n"
        child_content = f"- realm: browser\n  anchor: '{name}'\n"
        expected = {"realm": "browser", "anchor": name}

    with _temporary_config_file(ha, child_path, child_content), _temporary_config_file(ha, parent_path, parent_content):
        try:
            assert _call(ha, f"add_{kind}_file", file_path=parent_path)["success"]
            user = ha_user_client()
            if kind == "foundry":
                response = _call(user, "get_foundries")
                assert response["success"]
                assert response["result"]["foundries"][name] == expected
            else:
                assert expected in _connect_config(user)["uix_broker"]
        finally:
            assert _call(ha, f"remove_{kind}_file", file_path=parent_path)["success"]


@pytest.mark.parametrize("kind", ["foundry", "broker"])
def test_uix_param_selects_values_from_subfolder(ha, ha_user_client, kind):
    identifier = uuid4().hex
    name = f"uix_param_{identifier}"
    parent_path = f"uix_param_{identifier}.yaml"
    params_path = f"uix/uix_params_{identifier}.yaml"
    parameters = 'wall_panel: "Wall Panel"\nnumber: 42\nlist: [one, two]\nsettings: {color: blue}\nunused: not-selected\n'
    fields = (f"match: !uix_param [{params_path}, wall_panel]\n"
              f"    count: !uix_param [{params_path}, number]\n"
              f"    options: !uix_param [{params_path}, list]\n"
              f"    settings: !uix_param [{params_path}, settings]\n")
    if kind == "foundry":
        content = f"uix_foundries:\n  {name}:\n    {fields}"
    else:
        content = f"uix_broker:\n  - realm: browser\n    anchor: {name}\n    {fields}"
    with _temporary_config_file(ha, params_path, parameters), _temporary_config_file(ha, parent_path, content):
        try:
            assert _call(ha, f"add_{kind}_file", file_path=parent_path)["success"]
            user = ha_user_client()
            config = (_call(user, "get_foundries")["result"]["foundries"][name] if kind == "foundry" else
                      next(item for item in _connect_config(user)["uix_broker"] if item.get("anchor") == name))
            assert config["match"] == "Wall Panel"
            assert config["count"] == 42
            assert config["options"] == ["one", "two"]
            assert config["settings"] == {"color": "blue"}
            assert "not-selected" not in json.dumps(config)
        finally:
            assert _call(ha, f"remove_{kind}_file", file_path=parent_path)["success"]


@pytest.mark.parametrize("tag", ["!secret uix_security_mock_secret", "!env_var PATH"])
def test_uix_param_does_not_resolve_sensitive_tags(ha, ha_user_client, tag):
    identifier = uuid4().hex
    name = f"uix_param_{identifier}"
    path = f"uix_param_{identifier}.yaml"
    params = f"uix/uix_params_{identifier}.yaml"
    with _temporary_config_file(ha, params, f"private: {tag}\n"), _temporary_config_file(
        ha, path, f"uix_foundries:\n  {name}:\n    data: !uix_param [{params}, private]\n"
    ):
        try:
            assert _call(ha, "add_foundry_file", file_path=path)["success"]
            result = _call(ha_user_client(), "get_foundries")["result"]["foundries"][name]
            assert result["data"] is None
            assert "uix-security-mock-secret-value" not in json.dumps(result)
        finally:
            assert _call(ha, "remove_foundry_file", file_path=path)["success"]


@pytest.mark.parametrize("param", [
    "!uix_param [secrets.yaml, private]",
    "!uix_param [../secrets.yaml, private]",
    "!uix_param [.storage/auth, private]",
    "!uix_param [missing.yaml, private]",
    "!uix_param [missing.yaml]",
    "!uix_param [missing.yaml, private, extra]",
    "!uix_param missing.yaml",
])
def test_uix_param_rejects_private_paths_and_invalid_arguments(ha, param):
    path = f"uix_param_{uuid4().hex}.yaml"
    with _temporary_config_file(ha, path, f"uix_foundries:\n  sample:\n    value: {param}\n"):
        assert not _call(ha, "add_foundry_file", file_path=path).get("success")


def test_uix_param_rejects_missing_key_and_recursive_include(ha):
    identifier = uuid4().hex
    path = f"uix_param_{identifier}.yaml"
    child = f"uix/uix_params_{identifier}.yaml"
    with _temporary_config_file(ha, child, "present: value\n"), _temporary_config_file(
        ha, path, f"uix_foundries:\n  sample:\n    value: !uix_param [{child}, missing]\n"
    ):
        assert not _call(ha, "add_foundry_file", file_path=path).get("success")
        _replace_config_file(ha, child, f"present: !uix_param [{Path(child).name}, present]\n")
        _replace_config_file(ha, path, f"uix_foundries:\n  sample:\n    value: !uix_param [{child}, present]\n")
        assert not _call(ha, "add_foundry_file", file_path=path).get("success")


@pytest.mark.parametrize("tag", ["!secret uix_security_mock_secret", "!env_var PATH"])
def test_registered_yaml_blocks_sensitive_tags(ha, ha_user_client, tag):
    """Secrets and environment variables are blocked, including in included files."""
    identifier = uuid4().hex
    name = f"uix_security_{identifier}"
    parent_path = f"uix_security_{identifier}.yaml"
    child_path = f"uix/uix_security_{identifier}.yaml"
    with _temporary_config_file(ha, child_path, f"data: {tag}\n"), _temporary_config_file(
        ha, parent_path, f"uix_foundries:\n  {name}: !include {child_path}\n"
    ):
        try:
            assert _call(ha, "add_foundry_file", file_path=parent_path)["success"]
            response = _call(ha_user_client(), "get_foundries")
            assert response["success"]
            assert response["result"]["foundries"][name]["data"] is None
            assert "uix-security-mock-secret-value" not in json.dumps(response)
            if tag.startswith("!secret"):
                issues = ha._ws_call({"id": 1, "type": "repairs/list_issues"})
                assert issues["success"]
                assert sum(issue["domain"] == "uix" and issue["issue_id"] == "yaml_secret_exposure"
                           for issue in issues["result"]["issues"]) == 1
        finally:
            assert _call(ha, "remove_foundry_file", file_path=parent_path)["success"]


@pytest.mark.parametrize("include", ["../secrets.yaml", "secrets.yaml", ".storage/auth"])
def test_registered_yaml_blocks_private_includes(ha, include):
    """Registered files cannot include secrets, hidden paths, or parent paths."""
    path = f"uix_security_{uuid4().hex}.yaml"
    with _temporary_config_file(ha, path, f"uix_foundries: !include {include}\n"):
        response = _call(ha, "add_foundry_file", file_path=path)
        assert response.get("success") is False


@pytest.mark.parametrize("tag", ["!secret uix_security_mock_secret", "!env_var PATH"])
def test_registered_broker_yaml_blocks_sensitive_tags(ha, ha_user_client, tag):
    identifier = uuid4().hex
    path = f"uix_security_{identifier}.yaml"
    anchor = f"uix_security_{identifier}"
    content = f"uix_broker:\n  - realm: browser\n    anchor: {anchor}\n    value: {tag}\n"
    with _temporary_config_file(ha, path, content):
        try:
            assert _call(ha, "add_broker_file", file_path=path)["success"]
            interactions = _connect_config(ha_user_client())["uix_broker"]
            interaction = next(item for item in interactions if item.get("anchor") == anchor)
            assert interaction["value"] is None
            assert "uix-security-mock-secret-value" not in json.dumps(interactions)
        finally:
            assert _call(ha, "remove_broker_file", file_path=path)["success"]


@pytest.mark.parametrize("kind", ["foundry", "broker"])
@pytest.mark.parametrize("field", ["code", "pin"])
def test_registered_frontend_lock_secret_is_blocked(ha, ha_user_client, kind, field):
    identifier = uuid4().hex
    path = f"uix_security_{identifier}.yaml"
    name = f"uix_security_{identifier}"
    if kind == "foundry":
        content = f"uix_foundries:\n  {name}:\n    forge:\n      sparks:\n        - type: lock\n          locks:\n            - {field}: !secret uix_security_mock_secret\n"
    else:
        content = f"uix_broker:\n  - realm: browser\n    anchor: {name}\n    directives:\n      - type: lock\n        locks:\n          - {field}: !secret uix_security_mock_secret\n"
    with _temporary_config_file(ha, path, content):
        try:
            assert _call(ha, f"add_{kind}_file", file_path=path)["success"]
            user = ha_user_client()
            if kind == "foundry":
                config = _call(user, "get_foundries")["result"]["foundries"][name]
                lock = config["forge"]["sparks"][0]["locks"][0]
            else:
                config = next(item for item in _connect_config(user)["uix_broker"] if item.get("anchor") == name)
                lock = config["directives"][0]["locks"][0]
            assert lock[field] is None
            assert "uix-security-mock-secret-value" not in json.dumps(config)
        finally:
            assert _call(ha, f"remove_{kind}_file", file_path=path)["success"]

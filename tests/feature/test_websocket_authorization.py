"""Security regression tests against a disposable Home Assistant instance.

These tests describe the intended authorization boundary. They are expected to
fail on the unpatched implementation and pass once the websocket fix lands.
"""

import json
import os
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import pytest
from ha_testcontainer.visual.scenario_runner import _write_config_file


def _call(client, command, **fields):
    return client._ws_call({"id": 1, "type": f"uix/{command}", **fields})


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
    ("command", "fields"),
    [
        ("set_foundry", {"name": "{name}", "config": {"value": "modified"}}),
        ("delete_foundry", {"name": "{name}"}),
        ("add_foundry_file", {"file_path": "{missing}"}),
        ("remove_foundry_file", {"file_path": "{missing}"}),
        ("reload_foundry_files", {}),
        ("check_foundry_files", {}),
        ("add_broker_file", {"file_path": "{missing}"}),
        ("remove_broker_file", {"file_path": "{missing}"}),
        ("reload_broker_files", {}),
        ("check_broker_files", {}),
    ],
)
def test_non_admin_cannot_manage_configuration(ha, ha_user_client, command, fields):
    name = f"uix_security_{uuid4().hex}"
    missing = f"uix_security_missing_{uuid4().hex}.yaml"
    fields = {key: value.format(name=name, missing=missing) if isinstance(value, str) else value
              for key, value in fields.items()}
    initial = {"value": "original"}
    assert _call(ha, "set_foundry", name=name, config=initial)["success"]
    try:
        response = _call(ha_user_client(), command, **fields)
        foundries = _call(ha, "get_foundries")
        assert foundries["success"]
        assert foundries["result"]["foundries"].get(name) == initial
        assert response.get("success") is False, response
        assert response.get("error", {}).get("code") == "unauthorized", response
    finally:
        _call(ha, "delete_foundry", name=name)


def test_admin_can_manage_foundry_and_user_can_read_it(ha, ha_user_client):
    name = f"uix_security_{uuid4().hex}"
    config = {"value": "public test value"}
    try:
        assert _call(ha, "set_foundry", name=name, config=config)["success"]
        result = _call(ha_user_client(), "get_foundries")
        assert result["success"]
        assert result["result"]["foundries"][name] == config
    finally:
        assert _call(ha, "delete_foundry", name=name)["success"]


@pytest.mark.parametrize("command", ["reload_foundry_files", "check_foundry_files", "reload_broker_files", "check_broker_files"])
def test_admin_can_check_and_reload_files(ha, command):
    assert _call(ha, command)["success"]


@pytest.mark.parametrize(
    ("kind", "content"),
    [("foundry", "uix_foundries: {}\n"), ("broker", "uix_broker: []\n")],
)
def test_non_admin_cannot_register_valid_file(ha, ha_user_client, kind, content):
    path = f"uix_security_{uuid4().hex}.yaml"
    with _temporary_config_file(ha, path, content):
        try:
            response = _call(ha_user_client(), f"add_{kind}_file", file_path=path)
            assert response.get("success") is False, response
            assert response.get("error", {}).get("code") == "unauthorized", response
        finally:
            _call(ha, f"remove_{kind}_file", file_path=path)


@pytest.mark.parametrize(
    ("kind", "content"),
    [("foundry", "uix_foundries: {}\n"), ("broker", "uix_broker: []\n")],
)
def test_admin_can_register_and_remove_file(ha, kind, content):
    path = f"uix_security_{uuid4().hex}.yaml"
    with _temporary_config_file(ha, path, content):
        try:
            assert _call(ha, f"add_{kind}_file", file_path=path)["success"]
        finally:
            assert _call(ha, f"remove_{kind}_file", file_path=path)["success"]


@pytest.mark.parametrize(
    ("kind", "content"),
    [("foundry", "uix_foundries: {}\n"), ("broker", "uix_broker: []\n")],
)
def test_non_admin_cannot_remove_registered_file(ha, ha_user_client, kind, content):
    path = f"uix_security_{uuid4().hex}.yaml"
    with _temporary_config_file(ha, path, content):
        assert _call(ha, f"add_{kind}_file", file_path=path)["success"]
        try:
            response = _call(ha_user_client(), f"remove_{kind}_file", file_path=path)
            removed_by_admin = _call(ha, f"remove_{kind}_file", file_path=path)
            assert removed_by_admin["success"], "The non-admin removed the registered file"
            assert response.get("success") is False, response
            assert response.get("error", {}).get("code") == "unauthorized", response
        finally:
            _call(ha, f"remove_{kind}_file", file_path=path)


def test_non_admin_cannot_read_mock_token_from_storage(ha, ha_user_client):
    """Try the reported include chain using only a mock token in a test file."""
    identifier = uuid4().hex
    name = f"uix_security_{identifier}"
    relative_path = f".storage/uix_security_{identifier}.yaml"
    mock_token = f"mock-token-{identifier}"
    with _temporary_config_file(ha, relative_path, f"token: {mock_token}\n"):
        try:
            user = ha_user_client()
            write = _call(user, "set_foundry", name=name, config={"data": f"!include {relative_path}"})
            read = _call(user, "get_foundries")
            assert read["success"], read
            assert mock_token not in json.dumps(read["result"]), "Mock .storage token was exposed to a non-admin"
            assert write.get("success") is False, write
            assert write.get("error", {}).get("code") == "unauthorized", write
        finally:
            _call(ha, "delete_foundry", name=name)

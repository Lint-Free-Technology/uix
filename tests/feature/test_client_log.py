"""Regression coverage for client-supplied log limits."""

import importlib.util
import logging
from pathlib import Path
from types import SimpleNamespace

import pytest


_PATH = Path(__file__).resolve().parent.parent.parent / "custom_components/uix/client_log.py"
_SPEC = importlib.util.spec_from_file_location("uix_client_log", _PATH)
client_log = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(client_log)


def _connection(user_id="user-1"):
    return SimpleNamespace(user=SimpleNamespace(id=user_id), subscriptions={})


def test_client_messages_are_attributed_single_line_and_bounded(caplog):
    connection = _connection()
    with caplog.at_level(logging.INFO, logger="custom_components.uix.connection"):
        client_log.log_client_message(connection, "first\r\nsecond")
        client_log.log_client_message(connection, "a\x1b[31m\x85\u2028\u2029\t café")
        client_log.log_client_message(connection, "x" * 1000)
        client_log.log_client_message(connection, "y" * 1001)

    assert caplog.records[0].getMessage() == "Client-supplied UIX log message from user user-1: first  second"
    assert caplog.records[1].args[1] == "a [31m     café"
    assert caplog.records[2].args[1] == "x" * 1000
    assert len(caplog.records[3].args[1]) == 1000
    assert caplog.records[3].args[1].endswith("... [truncated]")


def test_rate_limit_is_per_connection_and_resets_each_window(monkeypatch, caplog):
    now = [100.0]
    monkeypatch.setattr(client_log, "monotonic", lambda: now[0])
    first = _connection()
    second = _connection()
    with caplog.at_level(logging.INFO, logger="custom_components.uix.connection"):
        for _ in range(25):
            client_log.log_client_message(first, "first")
        client_log.log_client_message(second, "second")
        now[0] += 59.999
        client_log.log_client_message(first, "still suppressed")
        now[0] += 0.001
        client_log.log_client_message(first, "new window")
        for _ in range(20):
            client_log.log_client_message(first, "next window")

    messages = [record.getMessage() for record in caplog.records]
    assert sum(message.endswith(": first") for message in messages) == 20
    assert sum("suppressed for user user-1" in message for message in messages) == 2
    assert any(message.endswith(": second") for message in messages)
    assert any(message.endswith(": new window") for message in messages)
    assert not any("still suppressed" in message for message in messages)


def test_connection_close_clears_limiter_state(monkeypatch):
    connection_module = pytest.importorskip("homeassistant.components.websocket_api.connection")
    monkeypatch.setattr(client_log, "monotonic", lambda: 100.0)
    connection = connection_module.ActiveConnection.__new__(connection_module.ActiveConnection)
    connection.user = SimpleNamespace(id="user-1")
    connection.subscriptions = {}
    client_log.log_client_message(connection, "message")
    limiter = next(iter(connection.subscriptions.values()))
    assert limiter.count == 1
    connection.async_handle_close()
    assert (limiter.started, limiter.count, limiter.suppressed) == (0, 0, False)
    assert not connection.subscriptions

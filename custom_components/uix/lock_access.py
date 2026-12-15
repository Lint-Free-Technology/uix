"""Backend-only UIX lock definitions and challenge handling."""

from __future__ import annotations

import asyncio
import hmac
import logging
import re
import time
from pathlib import Path

import voluptuous as vol
import yaml
from homeassistant.components import websocket_api
from homeassistant.core import Context, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.script import Script
from homeassistant.helpers.template import Template, is_template_string
from homeassistant.util.yaml import Secrets

from .const import (
    CONF_UIX_BROKER, CONF_UIX_BROKER_FILES, CONF_UIX_LOCKS,
    CONF_UIX_LOCK_FILES, DOMAIN, EVENT_FOUNDRIES_UPDATED, LEGACY_BROKER_LOCK,
)

_LOGGER = logging.getLogger(__name__)
_ALLOW = "@allow"
_WS_LOCKS = vol.All([str], vol.Length(min=1, max=100))
_DATA_LOCK_MANAGER = f"{DOMAIN}_lock_manager"


class _PrivateSecret(str):
    """Mark secret-derived values so they cannot become public dialog text."""


def _load_lock_file(hass, file_path):
    """Read a registered private lock file with Home Assistant secrets."""
    path = Path(hass.config.path(file_path))
    secrets = Secrets(Path(hass.config.config_dir))

    class PrivateLockLoader(yaml.SafeLoader):
        pass

    PrivateLockLoader.add_constructor(
        "!secret", lambda loader, node: _PrivateSecret(secrets.get(str(path), loader.construct_scalar(node)))
    )
    with path.open(encoding="utf-8") as stream:
        data = yaml.load(stream, Loader=PrivateLockLoader)
    if not isinstance(data, dict) or not isinstance(data.get("uix_locks"), dict):
        raise ValueError("A lock file must contain a uix_locks mapping")
    return _validate_definitions(data["uix_locks"])


def _validate_definitions(definitions):
    if not isinstance(definitions, dict) or any(
        not isinstance(name, str) or not name.strip() or name in {_ALLOW, LEGACY_BROKER_LOCK}
        or not isinstance(config, dict)
        for name, config in definitions.items()
    ):
        raise ValueError("Invalid lock definitions")
    for lock in definitions.values():
        maximum = lock.get("max_retries")
        if maximum is not None and (isinstance(maximum, bool) or not isinstance(maximum, int) or maximum < 1):
            raise ValueError("Invalid max_retries")
        _duration(lock.get("retry_delay"))
        _duration(lock.get("max_retries_delay"), 30)
    return definitions


def validate_lock_file(hass, file_path):
    """Return an options-flow error key for an invalid private lock file."""
    if not Path(hass.config.path(file_path)).is_file():
        return "lock_file_not_found"
    try:
        _load_lock_file(hass, file_path)
    except Exception:
        return "lock_file_invalid"
    return None


def check_all_lock_files(hass, file_paths):
    """Validate registered lock files without exposing their contents."""
    errors = []
    for file_path in file_paths:
        error_key = validate_lock_file(hass, file_path)
        if error_key is not None:
            errors.append({"file_path": file_path, "error_key": error_key})
    return {"errors": errors, "file_count": len(file_paths)}


def _lock_file_fingerprint(hass, file_paths):
    """Detect changes to lock files and possible Home Assistant secrets files."""
    paths = {Path(hass.config.config_dir) / "secrets.yaml"}
    for file_path in file_paths:
        path = Path(hass.config.path(file_path))
        paths.add(path)
        paths.update(parent / "secrets.yaml" for parent in path.parents)
    fingerprint = []
    for path in sorted(paths):
        try:
            stat = path.stat()
            fingerprint.append((str(path), stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns))
        except FileNotFoundError:
            fingerprint.append((str(path), None))
    return tuple(fingerprint)


def _load_locks(hass, file_paths, ui_locks):
    """Merge registered private files and UI locks without exposing either."""
    if not isinstance(file_paths, (tuple, list)):
        raise ValueError("Invalid lock file list")
    merged = {}
    for file_path in file_paths:
        if not isinstance(file_path, str) or not file_path:
            raise ValueError("Invalid lock file path")
        merged.update(_load_lock_file(hass, file_path))

    secrets = Secrets(Path(hass.config.config_dir))
    requester = hass.config.path("configuration.yaml")

    def resolve_ui_secret(value):
        if isinstance(value, dict):
            return {key: resolve_ui_secret(item) for key, item in value.items()}
        if isinstance(value, list):
            return [resolve_ui_secret(item) for item in value]
        if isinstance(value, str) and re.match(r"^!secret(?:\s|$)", value):
            parts = value.split()
            if len(parts) != 2:
                raise ValueError("Invalid secret reference")
            return _PrivateSecret(secrets.get(requester, parts[1]))
        return value

    merged.update(_validate_definitions(resolve_ui_secret(ui_locks)))
    return merged


def _duration(value, default=0):
    if value is None:
        return default
    if isinstance(value, bool):
        raise ValueError("Invalid retry duration")
    if isinstance(value, (float, int)):
        result = float(value) / 1000
    elif isinstance(value, str):
        match = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*(ms|s|m|h)\s*", value)
        if not match:
            raise ValueError("Invalid retry duration")
        result = float(match[1]) * {"ms": .001, "s": 1, "m": 60, "h": 3600}[match[2]]
    else:
        raise ValueError("Invalid retry duration")
    if not 0 <= result <= 86400:
        raise ValueError("Invalid retry duration")
    return result


class LockManager:
    """Resolve the current user's policy and serialize retry decisions."""

    def __init__(self, hass):
        self.hass = hass
        self.retries = {}
        self.mutex = asyncio.Lock()
        self._definitions_mutex = asyncio.Lock()
        self._definitions_cache = None
        self._definitions_generation = 0
        self._remove_config_listener = hass.bus.async_listen(EVENT_FOUNDRIES_UPDATED, self._invalidate_definitions)
        hass.bus.async_listen_once("homeassistant_stop", self._stop)

    @callback
    def _stop(self, _event):
        self._remove_config_listener()
        self._definitions_cache = None
        if self.hass.data.get(_DATA_LOCK_MANAGER) is self:
            self.hass.data.pop(_DATA_LOCK_MANAGER)

    @callback
    def _invalidate_definitions(self, _event):
        self._definitions_generation += 1
        self._definitions_cache = None

    async def _definitions(self, options):
        file_paths = options.get(CONF_UIX_LOCK_FILES, [])
        ui_locks = options.get(CONF_UIX_LOCKS, {})
        async with self._definitions_mutex:
            generation = self._definitions_generation
            fingerprint = await self.hass.async_add_executor_job(_lock_file_fingerprint, self.hass, file_paths)
            key = (repr(file_paths), repr(ui_locks), fingerprint)
            if self._definitions_cache is not None and self._definitions_cache[0] == key:
                return self._definitions_cache[1]
            definitions = await self.hass.async_add_executor_job(_load_locks, self.hass, file_paths, ui_locks)
            if generation == self._definitions_generation:
                self._definitions_cache = (key, definitions)
            return definitions

    async def _select(self, names, user):
        if _ALLOW in names and (names.count(_ALLOW) != 1 or names[-1] != _ALLOW):
            raise ValueError("The @allow fallback must appear once, at the end")
        if len(set(names)) != len(names):
            raise ValueError("Duplicate lock ID")
        entries = self.hass.config_entries.async_entries(DOMAIN)
        if not entries:
            raise ValueError("No UIX configuration")
        options = entries[0].options
        definitions = await self._definitions(options)
        if any(name != _ALLOW and (name not in definitions or not isinstance(definitions[name], dict)) for name in names):
            raise ValueError("Unknown or invalid lock ID")

        # Display names are convenient but are not guaranteed to be unique.
        users = await self.hass.auth.async_get_users()
        configured_names = set()
        for name in names:
            if name == _ALLOW:
                continue
            lock = definitions[name]
            for key in ("users", "except"):
                value = lock.get(key, [])
                if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
                    raise ValueError("Invalid user list")
                configured_names.update(value)
        if any(sum(candidate.name == name for candidate in users) != 1 for name in configured_names):
            raise ValueError("Unknown or ambiguous Home Assistant user name")

        active, inactive = [], []
        dynamic = any(
            isinstance(definitions[name].get("active"), str)
            and is_template_string(definitions[name]["active"])
            for name in names if name != _ALLOW
        )
        for index, name in enumerate(names):
            if name == _ALLOW:
                continue
            lock = definitions[name]
            selected_users = lock.get("users", [])
            admins = lock.get("admins", False)
            if not isinstance(admins, bool):
                raise ValueError("Invalid admins setting")
            explicit = user.name in selected_users
            if selected_users:
                matches = explicit or (user.is_admin and admins)
            else:
                matches = (not user.is_admin or admins) and user.name not in lock.get("except", [])
            if not matches:
                continue
            enabled = lock.get("active", True)
            if isinstance(enabled, str) and is_template_string(enabled):
                enabled = Template(enabled, self.hass).async_render(parse_result=True)
            if not isinstance(enabled, bool):
                raise ValueError("Lock active must be a boolean")
            (active if enabled else inactive).append((0 if explicit else 1, index, name, lock))
        if active:
            _, _, name, lock = min(active, key=lambda item: item[:2])
            return "challenge", name, lock, dynamic
        if inactive or _ALLOW in names or user.is_admin:
            return "allowed", None, None, dynamic
        return "blocked", None, None, dynamic

    async def _action(self, action, user, count, browser_id):
        if action is None:
            return
        try:
            sequence = cv.SCRIPT_SCHEMA([action])
            script = Script(self.hass, sequence, "UIX lock retry", "uix")
            variables = {"user": {"id": user.id, "name": user.name, "is_admin": user.is_admin},
                         "retry": count, "browser_id": browser_id}
            await script.async_run(variables, context=Context(user_id=user.id))
        except Exception as err:
            _LOGGER.warning("UIX lock retry action failed (%s)", type(err).__name__)

    def _confirmation(self, lock):
        confirmation = lock.get("confirmation", False)
        if isinstance(confirmation, _PrivateSecret) or (isinstance(confirmation, dict) and any(isinstance(value, _PrivateSecret) for value in confirmation.values())):
            raise ValueError("Secret values cannot be used in confirmation text")
        if not isinstance(confirmation, (bool, str, dict)):
            raise ValueError("Invalid lock confirmation")
        if isinstance(confirmation, dict) and (set(confirmation) - {"title", "text"} or any(not isinstance(v, str) for v in confirmation.values())):
            raise ValueError("Invalid lock confirmation")
        return confirmation

    async def status(self, names, user):
        state, name, lock, dynamic = await self._select(names, user)
        result = {"state": state, "dynamic": dynamic}
        if state == "challenge":
            code = lock.get("code", lock.get("pin"))
            if code is not None and (isinstance(code, bool) or not isinstance(code, (str, int))):
                raise ValueError("Invalid lock code")
            if code == "":
                code = None
            confirmation = self._confirmation(lock)
            result.update({"code_format": "number" if str(code).isdigit() else "text" if code is not None else None,
                           "confirmation": confirmation})
            retry = self.retries.get((user.id, name), (0, 0))
            result["retry_after"] = max(0, retry[1] - time.monotonic())
        return result

    async def verify(self, names, user, code, browser_id):
        async with self.mutex:
            state, name, lock, _ = await self._select(names, user)
            if state == "invalid":
                return {"allowed": False, "invalid": True}
            if state != "challenge":
                return {"allowed": state == "allowed"}
            expected = lock.get("code", lock.get("pin"))
            if expected is not None and (isinstance(expected, bool) or not isinstance(expected, (str, int))):
                raise ValueError("Invalid lock code")
            if expected == "":
                expected = None
            confirmation = self._confirmation(lock)
            key = (user.id, name)
            count, until = self.retries.get(key, (0, 0))
            if time.monotonic() < until:
                return {"allowed": False, "retry_after": until - time.monotonic()}
            if expected is None or hmac.compare_digest(str(expected).encode(), code.encode()):
                self.retries.pop(key, None)
                return {"allowed": True, "confirmation": confirmation}
            count += 1
            maximum = lock.get("max_retries")
            if maximum is not None and (isinstance(maximum, bool) or not isinstance(maximum, int) or maximum < 1):
                raise ValueError("Invalid max_retries")
            reached = maximum is not None and count >= maximum
            delay = _duration(lock.get("max_retries_delay"), 30) if reached else _duration(lock.get("retry_delay"))
            self.retries[key] = (0 if reached else count, time.monotonic() + max(1, delay))
        await self._action(lock.get("retry_action"), user, count, browser_id)
        if reached:
            await self._action(lock.get("failed_action"), user, count, browser_id)
        return {"allowed": False, "retry_after": max(1, delay)}


def async_register_lock_commands(hass):
    manager = hass.data.get(_DATA_LOCK_MANAGER)
    if manager is None:
        manager = hass.data[_DATA_LOCK_MANAGER] = LockManager(hass)

    @websocket_api.websocket_command({vol.Required("type"): "uix/lock/status", vol.Required("locks"): _WS_LOCKS})
    @websocket_api.async_response
    async def status(hass, connection, msg):
        try:
            connection.send_result(msg["id"], await manager.status(msg["locks"], connection.user))
        except Exception:
            connection.send_result(msg["id"], {"state": "invalid", "dynamic": True})

    @websocket_api.websocket_command({vol.Required("type"): "uix/lock/verify", vol.Required("locks"): _WS_LOCKS,
                                      vol.Required("password"): vol.All(str, vol.Length(max=1024)),
                                      vol.Optional("browser_id", default=""): vol.All(str, vol.Length(max=128))})
    @websocket_api.async_response
    async def verify(hass, connection, msg):
        try:
            result = await manager.verify(msg["locks"], connection.user, msg["password"], msg["browser_id"])
            connection.send_result(msg["id"], result)
        except Exception:
            connection.send_result(msg["id"], {"allowed": False, "invalid": True})

    @websocket_api.websocket_command({vol.Required("type"): "uix/lock/subscribe", vol.Required("locks"): _WS_LOCKS})
    @websocket_api.async_response
    async def subscribe(hass, connection, msg):
        """Notify the caller only when their own lock decision changes."""
        try:
            current = await manager.status(msg["locks"], connection.user)
        except Exception:
            # Keep the subscription so adding or repairing a policy can recover it.
            current = {"state": "invalid", "dynamic": True}

        def comparable(result):
            return {key: result.get(key) for key in ("state", "dynamic", "code_format", "confirmation")}

        previous = comparable(current)
        timer = None
        closed = False

        async def update():
            nonlocal previous
            try:
                result = comparable(await manager.status(msg["locks"], connection.user))
            except Exception:
                result = comparable({"state": "invalid", "dynamic": True})
            if not closed and result != previous:
                previous = result
                connection.send_message(websocket_api.event_message(msg["id"], {}))

        @callback
        def changed(_event):
            nonlocal timer
            if timer is None:
                def schedule():
                    nonlocal timer
                    timer = None
                    hass.async_create_task(update())
                timer = hass.loop.call_later(0.25, schedule)

        @callback
        def state_changed(event):
            if previous.get("dynamic"):
                changed(event)

        remove_state_listener = hass.bus.async_listen("state_changed", state_changed)
        remove_config_listener = hass.bus.async_listen(EVENT_FOUNDRIES_UPDATED, changed)

        @callback
        def unsubscribe():
            nonlocal closed
            closed = True
            remove_state_listener()
            remove_config_listener()
            if timer is not None:
                timer.cancel()

        connection.subscriptions[msg["id"]] = unsubscribe
        connection.send_result(msg["id"])
        # Recheck after registering the listener to close the initial race.
        changed(None)

    websocket_api.async_register_command(hass, status)
    websocket_api.async_register_command(hass, verify)
    websocket_api.async_register_command(hass, subscribe)

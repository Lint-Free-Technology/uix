"""Load UIX YAML with confined includes and blocked secret references."""

from functools import partial
from contextlib import contextmanager
import logging
import threading
from pathlib import Path

import yaml
from homeassistant.helpers import issue_registry as ir

from .const import DATA_PRIVATE_LOCK_FILES, DOMAIN

_LOGGER = logging.getLogger(__name__)
_SECRET_WARNING_LOCK = threading.Lock()
_SECRET_SCAN = threading.local()
_PRIVATE_FILES = {"secrets.yaml", "secrets.yml", "uix_locks.yaml"}


def _is_private_file(hass, path):
    """Protect secret files and every registered backend lock file."""
    if path.name.lower() in _PRIVATE_FILES or path == Path(hass.config.path("uix_locks.yaml")).resolve():
        return True
    return any(
        path == Path(hass.config.path(file_path)).resolve()
        for file_path in hass.data.get(DATA_PRIVATE_LOCK_FILES, ())
    )


class _UIXLoader(yaml.SafeLoader):
    """YAML loader whose includes remain within the registered file's directory."""

    def __init__(self, stream, hass, root, registered_file=None, ancestors=()):
        super().__init__(stream)
        self.hass = hass
        self.root = root
        self.registered_file = registered_file or stream.name
        self.directory = Path(stream.name).resolve().parent
        self.source_file = str(Path(stream.name).resolve())
        self.ancestors = (*ancestors, Path(self.source_file))

    def include_path(self, node):
        value = self.construct_scalar(node)
        requested = Path(value)
        if any(part.startswith(".") and part not in {".", ".."} for part in requested.parts):
            raise ValueError("UIX YAML include points to a private file")
        path = (self.directory / requested).resolve()
        try:
            relative = path.relative_to(self.root)
        except ValueError as err:
            raise ValueError("UIX YAML include is outside the registered file's directory") from err
        if any(part.startswith(".") for part in relative.parts) or _is_private_file(self.hass, path):
            raise ValueError("UIX YAML include points to a private file")
        return path

    def load_file(self, path):
        if path.resolve() in self.ancestors:
            raise ValueError("UIX YAML includes cannot be recursive")
        with path.open(encoding="utf-8") as stream:
            loader = _UIXLoader(stream, self.hass, self.root, self.registered_file, self.ancestors)
            try:
                return loader.get_single_data()
            finally:
                loader.dispose()


def _include(loader, node):
    value = loader.load_file(loader.include_path(node))
    return {} if value is None else value


def _uix_param(loader, node):
    """Read one named value from a confined YAML mapping."""
    if not isinstance(node, yaml.SequenceNode):
        raise ValueError("!uix_param requires [file, key]")
    values = loader.construct_sequence(node, deep=True)
    if len(values) != 2 or any(not isinstance(value, str) or not value for value in values):
        raise ValueError("!uix_param requires [file, key] as non-empty strings")
    filename, key = values
    path = loader.include_path(yaml.ScalarNode(tag="tag:yaml.org,2002:str", value=filename))
    parameters = loader.load_file(path)
    if not isinstance(parameters, dict) or key not in parameters:
        raise ValueError("!uix_param file must contain the requested key")
    return parameters[key]


def _include_dir(loader, node):
    directory = loader.include_path(node)
    if not directory.is_dir():
        raise ValueError("UIX YAML include directory does not exist")
    files = sorted(path for path in directory.rglob("*.yaml") if path.is_file())
    values = []
    for path in files:
        resolved = path.resolve()
        try:
            relative = resolved.relative_to(loader.root)
        except ValueError as err:
            raise ValueError("UIX YAML include is outside the registered file's directory") from err
        source_relative = path.relative_to(loader.root)
        if (any(part.startswith(".") for part in (*relative.parts, *source_relative.parts))
                or _is_private_file(loader.hass, resolved)):
            continue
        values.append((path.stem, loader.load_file(resolved)))
    if node.tag == "!include_dir_named":
        return {name: {} if value is None else value for name, value in values}
    if node.tag == "!include_dir_list":
        return [value for _, value in values if value is not None]
    if node.tag == "!include_dir_merge_named":
        return {key: item for _, value in values if isinstance(value, dict) for key, item in value.items()}
    return [item for _, value in values if isinstance(value, list) for item in value]


def _blocked_tag(loader, node):
    _LOGGER.warning("UIX blocked %s while loading %s because its contents are sent to clients", node.tag, loader.registered_file)
    return None


def report_blocked_secret(hass, source=None):
    """Report blocked frontend secrets once per Home Assistant session."""
    if getattr(_SECRET_SCAN, "active", False):
        _SECRET_SCAN.found = True
        return
    with _SECRET_WARNING_LOCK:
        hass.data["uix_yaml_secret_seen_generation"] = hass.data.get("uix_yaml_secret_seen_generation", 0) + 1
        if not hass.data.get("uix_yaml_secret_blocked_warned"):
            hass.data["uix_yaml_secret_blocked_warned"] = True
            _LOGGER.warning("UIX blocked !secret in Foundry or Broker configuration%s", f" from {source}" if source else "")
        if not hass.data.get("uix_yaml_secret_issue_active"):
            hass.data["uix_yaml_secret_issue_active"] = True
            hass.loop.call_soon_threadsafe(partial(
                ir.async_create_issue,
                hass,
                DOMAIN,
                "yaml_secret_exposure",
                is_fixable=False,
                is_persistent=True,
                severity=ir.IssueSeverity.WARNING,
                translation_key="yaml_secret_exposure",
                learn_more_url="https://uix.lf.technology/forge/foundries/#yaml-security",
            ))


@contextmanager
def scan_blocked_secrets():
    """Collect blocked YAML secrets without changing the repair during a scan."""
    previous = (getattr(_SECRET_SCAN, "active", False), getattr(_SECRET_SCAN, "found", False))
    _SECRET_SCAN.active = True
    _SECRET_SCAN.found = False
    try:
        yield _SECRET_SCAN
    finally:
        _SECRET_SCAN.active, _SECRET_SCAN.found = previous


def clear_blocked_secret_issue(hass, seen_generation):
    """Clear a resolved repair unless a newer read found a blocked secret."""
    with _SECRET_WARNING_LOCK:
        if hass.data.get("uix_yaml_secret_seen_generation", 0) != seen_generation:
            return
        hass.data["uix_yaml_secret_issue_active"] = False
        ir.async_delete_issue(hass, DOMAIN, "yaml_secret_exposure")


def _blocked_secret(loader, node):
    """Never resolve secrets in configuration sent to clients."""
    report_blocked_secret(loader.hass, loader.registered_file)
    return None


_UIXLoader.add_constructor("!include", _include)
_UIXLoader.add_constructor("!uix_param", _uix_param)
for _tag in ("!include_dir_named", "!include_dir_list", "!include_dir_merge_named", "!include_dir_merge_list"):
    _UIXLoader.add_constructor(_tag, _include_dir)
_UIXLoader.add_constructor("!secret", _blocked_secret)
_UIXLoader.add_constructor("!env_var", _blocked_tag)


def load_uix_yaml(hass, path):
    """Read a registered UIX YAML file and its permitted includes."""
    path = Path(path).resolve()
    if _is_private_file(hass, path):
        raise ValueError("A private file cannot be registered as UIX YAML")
    with path.open(encoding="utf-8") as stream:
        loader = _UIXLoader(stream, hass, path.parent)
        try:
            return loader.get_single_data()
        finally:
            loader.dispose()

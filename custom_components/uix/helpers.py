import json
import logging
import re
from functools import partial
from pathlib import Path

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN
from .yaml_loader import load_uix_yaml, report_blocked_secret, scan_blocked_secrets

_LOGGER = logging.getLogger(__name__)

FOUNDRY_FILE_TOP_LEVEL_KEY = "uix_foundries"
BROKER_FILE_TOP_LEVEL_KEY = "uix_broker"


def _sanitize_ui_values(value, hass):
    """Remove YAML tag expressions from settings served to clients."""
    if isinstance(value, dict):
        return {key: _sanitize_ui_values(item, hass) for key, item in value.items()}
    if isinstance(value, list):
        return [_sanitize_ui_values(item, hass) for item in value]
    if isinstance(value, str) and re.match(r"^\s*!(?:include(?:_dir_(?:named|list|merge_named|merge_list))?|uix_param|secret|env_var)(?:\s|$)", value):
        if re.match(r"^\s*!secret(?:\s|$)", value):
            report_blocked_secret(hass)
        else:
            _LOGGER.warning("UIX blocked a YAML tag expression in UI-managed configuration")
        return None
    return value


def get_version(hass: HomeAssistant):
    with open(hass.config.path(f"custom_components/{DOMAIN}/manifest.json"), "r") as fp:
        manifest = json.load(fp)
        return manifest["version"]

def resolve_foundries(hass: HomeAssistant, foundries: dict) -> dict:
    """Remove tag expressions without interpreting strings as YAML."""
    return _sanitize_ui_values(foundries, hass)


def validate_foundry_file(hass: HomeAssistant, file_path: str) -> str | None:
    """Validate a foundry file.

    Returns an error key string if the file fails validation, or ``None`` if
    the file is valid and ready to load.

    This function performs file I/O and must be called from an executor thread
    (e.g. via :meth:`~homeassistant.core.HomeAssistant.async_add_executor_job`).
    """
    path = Path(file_path)
    if not path.is_absolute():
        path = Path(hass.config.config_dir) / path

    if not path.exists():
        return "file_not_found"

    try:
        content = load_uix_yaml(hass, path)
    except Exception:
        _LOGGER.exception("Failed to parse foundry file: %s", path)
        return "file_parse_error"

    if not isinstance(content, dict):
        return "file_invalid_structure"

    foundries = content.get(FOUNDRY_FILE_TOP_LEVEL_KEY)
    if foundries is None:
        return "file_missing_key"

    if not isinstance(foundries, dict):
        return "file_invalid_foundries"

    return None


def check_all_foundry_files(
    hass: HomeAssistant, file_paths: list[str]
) -> dict:
    """Validate all registered foundry files.

    Returns a dict with:
    - ``errors``: list of ``{file_path, error_key}`` dicts for files that
      failed validation.
    - ``file_count``: total number of registered files.

    This function performs file I/O and must be called from an executor thread
    (e.g. via :meth:`~homeassistant.core.HomeAssistant.async_add_executor_job`).
    """
    errors = []
    for file_path in file_paths:
        error_key = validate_foundry_file(hass, file_path)
        if error_key is not None:
            errors.append({"file_path": file_path, "error_key": error_key})
    return {"errors": errors, "file_count": len(file_paths)}


def load_foundries_from_files(hass: HomeAssistant, file_paths: list[str]) -> dict:
    """Load and merge foundries from a list of YAML files.

    Each file must have a top-level ``uix_foundries`` key that is a mapping.
    Files that cannot be found, fail to parse, or have an invalid structure are
    logged and skipped.  Later files in *file_paths* override earlier ones when
    foundry names collide.

    This function performs file I/O and must be called from an executor thread
    (e.g. via :meth:`~homeassistant.core.HomeAssistant.async_add_executor_job`).
    """
    result: dict = {}

    for file_path in file_paths:
        path = Path(file_path)
        if not path.is_absolute():
            path = Path(hass.config.config_dir) / path

        if not path.exists():
            _LOGGER.error("Foundry file not found: %s", path)
            continue

        try:
            content = load_uix_yaml(hass, path)
        except Exception:
            _LOGGER.error("Failed to parse foundry file: %s", path, exc_info=True)
            continue

        if not isinstance(content, dict):
            _LOGGER.error("Foundry file %s must be a YAML mapping", path)
            continue

        foundries = content.get(FOUNDRY_FILE_TOP_LEVEL_KEY)
        if not isinstance(foundries, dict):
            _LOGGER.error(
                "Foundry file %s must have a top-level '%s' mapping",
                path,
                FOUNDRY_FILE_TOP_LEVEL_KEY,
            )
            continue

        result.update(foundries)

    return result


def get_all_foundries(
    hass: HomeAssistant, foundries: dict, file_paths: list[str]
) -> dict:
    """Return all foundries merged from files and the config entry.

    File-based foundries are loaded first; config-entry foundries are applied
    on top so that UI-configured entries take precedence over file entries when
    names collide. YAML tags are processed only in registered files.

    This function performs file I/O and must be called from an executor thread
    (e.g. via :meth:`~homeassistant.core.HomeAssistant.async_add_executor_job`).
    """
    file_foundries = load_foundries_from_files(hass, file_paths)
    merged = {**file_foundries, **foundries}
    return resolve_foundries(hass, merged)


def resolve_broker_config(hass: HomeAssistant, interactions: list[dict], *, files_valid=True) -> list[dict]:
    """Sanitize Broker settings without interpreting YAML tags in UI values."""
    hass.loop.call_soon_threadsafe(partial(ir.async_delete_issue, hass, DOMAIN, "legacy_broker_locks"))
    return _sanitize_ui_values(interactions, hass)


def validate_broker_file(hass: HomeAssistant, file_path: str) -> str | None:
    """Validate a YAML file containing a top-level ``uix_broker`` list."""
    path = Path(file_path)
    if not path.is_absolute():
        path = Path(hass.config.config_dir) / path
    if not path.exists():
        return "broker_file_not_found"

    try:
        content = load_uix_yaml(hass, path)
    except Exception:
        _LOGGER.exception("Failed to parse UIX Broker file: %s", path)
        return "broker_file_parse_error"

    if not isinstance(content, dict):
        return "broker_file_invalid_structure"
    if BROKER_FILE_TOP_LEVEL_KEY not in content:
        return "broker_file_missing_key"
    if not isinstance(content[BROKER_FILE_TOP_LEVEL_KEY], list):
        return "broker_file_invalid_config"
    return None


def load_broker_configs_from_files(
    hass: HomeAssistant, file_paths: list[str]
) -> list[dict]:
    """Load Broker interactions in registration order from valid YAML files."""
    return _load_broker_configs_from_files(hass, file_paths)[0]


def _load_broker_configs_from_files(hass: HomeAssistant, file_paths: list[str]) -> tuple[list[dict], bool]:
    """Load interactions and report whether every registered file was valid."""
    interactions: list[dict] = []
    files_valid = True
    for file_path in file_paths:
        path = Path(file_path)
        if not path.is_absolute():
            path = Path(hass.config.config_dir) / path
        if not path.exists():
            _LOGGER.error("UIX Broker file not found: %s", path)
            files_valid = False
            continue
        try:
            content = load_uix_yaml(hass, path)
        except Exception:
            _LOGGER.error("Failed to parse UIX Broker file: %s", path, exc_info=True)
            files_valid = False
            continue
        if not isinstance(content, dict) or not isinstance(content.get(BROKER_FILE_TOP_LEVEL_KEY), list):
            _LOGGER.error(
                "UIX Broker file %s must have a top-level '%s' list",
                path,
                BROKER_FILE_TOP_LEVEL_KEY,
            )
            files_valid = False
            continue
        interactions.extend(content[BROKER_FILE_TOP_LEVEL_KEY])
    return interactions, files_valid


def check_all_broker_files(
    hass: HomeAssistant, file_paths: list[str]
) -> dict:
    """Validate all registered Broker files."""
    errors = []
    for file_path in file_paths:
        error_key = validate_broker_file(hass, file_path)
        if error_key is not None:
            errors.append({"file_path": file_path, "error_key": error_key})
    return {"errors": errors, "file_count": len(file_paths)}


def get_all_broker_configs(
    hass: HomeAssistant, interactions: list[dict], file_paths: list[str]
) -> list[dict]:
    """Return resolved Broker interactions from files followed by UI settings.

    File interactions preserve their registration and YAML order. The UI-managed
    interaction list is appended, so it is the final configuration source.
    """
    file_interactions, files_valid = _load_broker_configs_from_files(hass, file_paths)
    merged = [*file_interactions, *interactions]
    return resolve_broker_config(hass, merged, files_valid=files_valid)


def check_frontend_secret_references(hass, foundries, foundry_files, interactions, broker_files):
    """Check every registered and UI-managed source before clearing the repair."""
    def contains_secret(value):
        if isinstance(value, dict):
            return any(contains_secret(item) for item in value.values())
        if isinstance(value, list):
            return any(contains_secret(item) for item in value)
        return isinstance(value, str) and bool(re.match(r"^\s*!secret(?:\s|$)", value))

    with scan_blocked_secrets() as scan:
        foundry_result = check_all_foundry_files(hass, foundry_files)
        broker_result = check_all_broker_files(hass, broker_files)
        found = scan.found or contains_secret(foundries) or contains_secret(interactions)
    return found, not foundry_result["errors"] and not broker_result["errors"]

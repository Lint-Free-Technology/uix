from homeassistant.components import frontend as ha_frontend
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv

from .const import (
    DOMAIN,
    FRONTEND_SCRIPT_URL,
    FRONTEND_SCRIPT_TOOLS_PANEL,
    EVENT_FOUNDRIES_UPDATED,
    CONF_UIX_LOCK_FILES,
    DATA_PRIVATE_LOCK_FILES,
    CONF_FOUNDRIES,
    CONF_FOUNDRY_FILES,
    CONF_UIX_BROKER,
    CONF_UIX_BROKER_FILES,
)
from .helpers import check_frontend_secret_references
from .yaml_loader import clear_blocked_secret_issue, report_blocked_secret
from .frontend import (
    async_get_frontend_asset_snapshot,
    async_register_frontend_script_resource,
    async_register_static_path, 
    async_remove_frontend_script_resource
)
from .connection import async_setup_connection
from .custom_sidebar_panel import (
    async_remove_custom_sidebar_panels,
    async_sync_custom_sidebar_panels,
)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

async def _async_initialize_integration(
    hass: HomeAssistant,
    config_entry: ConfigEntry,
) -> bool:
    """Initialize the integration."""
    await async_register_frontend_script_resource(hass, FRONTEND_SCRIPT_URL)
    await async_sync_custom_sidebar_panels(hass, config_entry.options)
    snapshot = await async_get_frontend_asset_snapshot(hass)
    ha_frontend.async_register_built_in_panel(
        hass,
        "custom",
        frontend_url_path="uix-tools",
        sidebar_title="UIX Tools",
        sidebar_icon="mdi:tools",
        require_admin=True,
        config={
            "_panel_custom": {
                "name": "uix-tools-panel",
                "module_url": f"/{DOMAIN}/{FRONTEND_SCRIPT_TOOLS_PANEL}?v={snapshot.version}",
            },
        },
    )

    return True

async def _async_cleanup_integration(
    hass: HomeAssistant,
) -> bool:
    """Cleanup the integration."""
    ha_frontend.async_remove_panel(hass, "uix-tools", warn_if_unknown=False)
    async_remove_custom_sidebar_panels(hass)
    await async_remove_frontend_script_resource(hass)

    return True

async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    entries = hass.config_entries.async_entries(DOMAIN)
    hass.data[DATA_PRIVATE_LOCK_FILES] = tuple(entries[0].options.get(CONF_UIX_LOCK_FILES, [])) if entries else ()
    await async_register_static_path(hass)
    await async_setup_connection(hass)
    return True

async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data[DATA_PRIVATE_LOCK_FILES] = tuple(entry.options.get(CONF_UIX_LOCK_FILES, []))
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    generation = 0

    async def check_secrets(current_generation):
        options = entry.options
        seen = hass.data.get("uix_yaml_secret_seen_generation", 0)
        found, valid = await hass.async_add_executor_job(
            check_frontend_secret_references, hass,
            options.get(CONF_FOUNDRIES, {}), options.get(CONF_FOUNDRY_FILES, []),
            options.get(CONF_UIX_BROKER, []), options.get(CONF_UIX_BROKER_FILES, []),
        )
        if current_generation != generation:
            return
        if found:
            report_blocked_secret(hass)
        elif valid:
            clear_blocked_secret_issue(hass, seen)

    @callback
    def schedule_secret_check(_event=None):
        nonlocal generation
        generation += 1
        hass.async_create_task(check_secrets(generation))

    entry.async_on_unload(hass.bus.async_listen(EVENT_FOUNDRIES_UPDATED, schedule_secret_check))
    schedule_secret_check()
    return await _async_initialize_integration(hass, entry)


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Fire the foundries updated event when integration options change."""
    hass.data[DATA_PRIVATE_LOCK_FILES] = tuple(entry.options.get(CONF_UIX_LOCK_FILES, []))
    await async_sync_custom_sidebar_panels(hass, entry.options)
    hass.bus.async_fire(EVENT_FOUNDRIES_UPDATED, {})

async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return await _async_cleanup_integration(hass)

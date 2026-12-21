DOMAIN = "uix"
NAME = "UI eXtension for Home Assistant"

# Internal marker substituted only for legacy Broker lock directives.
LEGACY_BROKER_LOCK = "__uix_broker_migration__"

CARD_MOD_FRONTEND_SCRIPT_URL = "card-mod.js"
FRONTEND_SCRIPT_URL = "uix.js"
FRONTEND_SCRIPT_FRAME = "uixFrame.js"
FRONTEND_SCRIPT_CUSTOM_SIDEBAR_PANEL = "uixCustomSidebarPanel.js"

DATA_EXTRA_MODULE_URL = "frontend_extra_module_url"
DATA_FRONTEND_ASSET_SNAPSHOT = f"{DOMAIN}_frontend_asset_snapshot"

WS_CONNECT = f"{DOMAIN}/connect"
WS_LOG = f"{DOMAIN}/log"
WS_RENDER_TEMPLATE = f"{DOMAIN}/render_template"

CONF_FOUNDRIES = "foundries"
CONF_UIX_BROKER = "uix_broker"
CONF_UIX_BROKER_FILES = "uix_broker_files"
CONF_FOUNDRY_FILES = "foundry_files"
CONF_UIX_LOCKS = "uix_locks"
CONF_UIX_LOCK_FILES = "uix_lock_files"
DATA_PRIVATE_LOCK_FILES = f"{DOMAIN}_private_lock_files"
CONF_CUSTOM_SIDEBAR_PANELS = "custom_sidebar_panels"
CONF_CUSTOM_SIDEBAR_PANEL_ICON = "icon"
CONF_CUSTOM_SIDEBAR_PANEL_OPEN_IN_NEW_TAB = "open_in_new_tab"
CONF_CUSTOM_SIDEBAR_PANEL_REQUIRE_ADMIN = "require_admin"
CONF_CUSTOM_SIDEBAR_PANEL_TARGET = "target"
CONF_CUSTOM_SIDEBAR_PANEL_TITLE = "title"

CONF_HASS_THROTTLE_ENABLE = "hass_throttle_enable"
CONF_HASS_THROTTLE_MS = "hass_throttle_ms"
DEFAULT_HASS_THROTTLE_MS = 200

CONF_DIALOG_APPLY_AFTER_SHOW = "dialog_apply_after_show"
CONF_DISABLE_HASH_TEMPLATE_VARIABLE = "disable_hash_template_variable"
CONF_DISABLE_ICON_STYLING = "disable_icon_styling"
CONF_DISABLE_ENTITY_PICTURE_IMAGE_OVERRIDE = "disable_entity_picture_image_override"

CONF_ALWAYS_PATCH_HA_CARD = "always_patch_ha_card"
# Deprecated storage key retained when reading existing configuration entries.
CONF_STYLE_CUSTOM_PANELS = "style_custom_panels"
CONF_STYLE_FRAME_PANELS = "style_frame_panels"

CUSTOM_SIDEBAR_PANEL_COMPONENT = "uix-custom-sidebar-panel"
CUSTOM_SIDEBAR_PANEL_PATH_PREFIX = "uix-sidebar-"
DATA_CUSTOM_SIDEBAR_PANELS = f"{DOMAIN}_custom_sidebar_panels"

WS_GET_FOUNDRIES = f"{DOMAIN}/get_foundries"
WS_SET_FOUNDRY = f"{DOMAIN}/set_foundry"
WS_DELETE_FOUNDRY = f"{DOMAIN}/delete_foundry"
WS_ADD_FOUNDRY_FILE = f"{DOMAIN}/add_foundry_file"
WS_REMOVE_FOUNDRY_FILE = f"{DOMAIN}/remove_foundry_file"
WS_RELOAD_FOUNDRY_FILES = f"{DOMAIN}/reload_foundry_files"
WS_CHECK_FOUNDRY_FILES = f"{DOMAIN}/check_foundry_files"
WS_ADD_BROKER_FILE = f"{DOMAIN}/add_broker_file"
WS_REMOVE_BROKER_FILE = f"{DOMAIN}/remove_broker_file"
WS_RELOAD_BROKER_FILES = f"{DOMAIN}/reload_broker_files"
WS_CHECK_BROKER_FILES = f"{DOMAIN}/check_broker_files"
WS_RELOAD_LOCK_FILES = f"{DOMAIN}/reload_lock_files"
WS_CHECK_LOCK_FILES = f"{DOMAIN}/check_lock_files"

EVENT_FOUNDRIES_UPDATED = f"{DOMAIN}_foundries_updated"

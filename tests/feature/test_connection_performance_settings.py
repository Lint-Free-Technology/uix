"""Performance option overrides against the running UIX integration."""

import pytest


@pytest.mark.parametrize(("option", "getter", "setter"), [
    ("disable_hash_template_variable", "disableHashTemplateVariable", "setDisableHashTemplateVariableOverride"),
    ("disable_icon_styling", "disableIconStyling", "setDisableIconStylingOverride"),
    ("disable_entity_picture_image_override", "disableEntityPictureImageOverride", "setDisableEntityPictureImageOverrideOverride"),
])
def test_performance_setting_and_browser_override(ha, ha_page, ha_url, ha_lovelace_url_path, option, getter, setter):
    entries = ha.api("GET", "config/config_entries/entry").json()
    entry_id = next(entry["entry_id"] for entry in entries if entry.get("domain") == "uix")

    def form():
        response = ha.api("POST", "config/config_entries/options/flow", json={"handler": entry_id})
        response.raise_for_status()
        flow_id = response.json()["flow_id"]
        response = ha.api("POST", f"config/config_entries/options/flow/{flow_id}", json={"next_step_id": "performance_settings"})
        response.raise_for_status()
        return flow_id, response.json()

    def save(flow_id, values):
        response = ha.api("POST", f"config/config_entries/options/flow/{flow_id}", json=values)
        response.raise_for_status()
        assert response.json()["type"] == "create_entry"

    flow_id, schema = form()
    original = {field["name"]: field.get("default", False) for field in schema["data_schema"]}
    try:
        save(flow_id, {**original, option: True})
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
        ha_page.wait_for_function("getter => window.uixCoordinator && window.uixCoordinator.ready && window.uixCoordinator[getter] === true", arg=getter, timeout=20000)
        ha_page.evaluate("setter => window.uixCoordinator[setter](false)", setter)
        assert ha_page.evaluate("getter => window.uixCoordinator[getter]", getter) is False
        ha_page.evaluate("setter => window.uixCoordinator[setter](null)", setter)
        assert ha_page.evaluate("getter => window.uixCoordinator[getter]", getter) is True
    finally:
        flow_id, _ = form()
        save(flow_id, original)

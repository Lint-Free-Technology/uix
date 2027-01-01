"""Frame panel settings through the running Home Assistant integration."""


def test_style_frame_panels_setting_and_legacy_override(ha, ha_page, ha_url, ha_lovelace_url_path):
    entries = ha.api("GET", "config/config_entries/entry").json()
    entry_id = next(entry["entry_id"] for entry in entries if entry.get("domain") == "uix")

    def form():
        response = ha.api("POST", "config/config_entries/options/flow", json={"handler": entry_id})
        response.raise_for_status()
        flow_id = response.json()["flow_id"]
        response = ha.api("POST", f"config/config_entries/options/flow/{flow_id}", json={"next_step_id": "experimental_settings"})
        response.raise_for_status()
        return flow_id, response.json()

    def save(flow_id, values):
        response = ha.api("POST", f"config/config_entries/options/flow/{flow_id}", json=values)
        response.raise_for_status()
        assert response.json()["type"] == "create_entry"

    flow_id, schema = form()
    original = {field["name"]: field.get("default", False) for field in schema["data_schema"]}
    try:
        save(flow_id, {**original, "style_frame_panels": True})
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
        ha_page.wait_for_function("() => window.uixCoordinator && window.uixCoordinator.ready && window.uixCoordinator.styleFramePanels", timeout=20000)
        assert ha_page.evaluate("window.uixCoordinator.styleCustomPanels") is True
        ha_page.evaluate("window.uixCoordinator.setStyleFramePanelsOverride(false)")
        assert ha_page.evaluate("window.uixCoordinator.styleFramePanels") is False
        ha_page.evaluate("window.uixCoordinator.setStyleCustomPanelsOverride(null)")
        assert ha_page.evaluate("window.uixCoordinator.styleFramePanels") is True

        # Older backends sent only style_custom_panels. Exercise the legacy
        # payload on the actual initialized coordinator without replacing it.
        result = ha_page.evaluate("""() => {
          const coordinator = window.uixCoordinator;
          const previous = coordinator._data;
          try {
            coordinator._data = {style_custom_panels: true};
            return coordinator.styleCustomPanels;
          } finally {
            coordinator._data = previous;
          }
        }""")
        assert result is True
    finally:
        flow_id, _ = form()
        save(flow_id, original)

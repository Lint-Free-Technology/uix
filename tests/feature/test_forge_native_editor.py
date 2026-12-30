"""Regression coverage for the embedded Forge native editor."""

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario
from playwright.sync_api import Page


def test_forge_native_editor_dialog(ha, ha_page: Page, ha_url: str, ha_lovelace_url_path: str) -> None:
    scenario = {
        "id": "forge-editor",
        "view_path": "forge-editor",
        "card": {
            "type": "custom:uix-forge",
            "forge": {"mold": "card"},
            "element_base": {"type": "tile", "entity": "sun.sun"},
        },
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/forge-editor")
        ha_page.locator("uix-forge").first.wait_for()
        ha_page.locator("hui-view").evaluate("el => el.dispatchEvent(new CustomEvent('ll-edit-card', { detail: { path: ['views', 0, 'sections', 0, 'cards', 0] }, bubbles: true, composed: true }))")
        ha_page.locator("hui-dialog-edit-card").wait_for(state="attached", timeout=10000)
        ha_page.locator("hui-dialog-edit-card ha-entity-picker ha-icon-button.clear").click(timeout=15000)
        dialog = ha_page.locator("hui-dialog-edit-card").element_handle()
        ha_page.wait_for_function("el => el._cardConfig.element_base.entity === undefined", arg=dialog, timeout=5000)
        ha_page.get_by_role("button", name="Save", exact=True).click()
        ha_page.locator("hui-dialog-edit-card ha-dialog").wait_for(state="hidden", timeout=10000)
        ha_page.locator("hui-view").evaluate("el => el.dispatchEvent(new CustomEvent('ll-edit-card', { detail: { path: ['views', 0, 'sections', 0, 'cards', 0] }, bubbles: true, composed: true }))")
        ha_page.locator("hui-dialog-edit-card ha-entity-picker").wait_for(state="attached", timeout=10000)
        assert ha_page.locator("hui-dialog-edit-card").evaluate("el => el._cardConfig.element_base.entity") is None
    finally:
        clear_scenario(ha, ha_lovelace_url_path)

"""Badge preview propagation through Home Assistant's badge wrapper."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario


@pytest.mark.parametrize("mold", ["badge", "card_as_badge", "row_as_badge"])
def test_badge_mold_tracks_containing_badge_preview(ha, ha_page, ha_url, ha_lovelace_url_path, mold):
    element = {"entity": "light.bed_light"}
    if mold == "badge":
        element["type"] = "entity"
    elif mold == "card_as_badge":
        element["type"] = "tile"
    scenario = {
        "id": "forge_badge_preview",
        "view_path": "forge-badge-preview",
        "dashboard": {"views": [{"type": "sections", "path": "forge-badge-preview", "title": "Badge preview", "badges": [
            {"type": "custom:uix-forge", "forge": {"mold": mold}, "element": element},
        ]}]},
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        goto_scenario(ha_page, ha_url, ha_lovelace_url_path, scenario["view_path"])
        forge = ha_page.locator("hui-badge uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        result = forge.evaluate("""forge => {
          const parent = forge.parentElement;
          const badge = parent.localName === 'ha-skeleton-overlay' ? parent.parentElement : parent;
          const mold = forge.mold;
          const before = badge.preview;
          badge.preview = true;
          const initial = mold.isPreview();
          forge.remove();
          parent.appendChild(forge);
          const connected = forge.preview;
          badge.preview = false;
          const updated = mold.isPreview();
          forge.remove();
          const disconnected = forge.preview;
          parent.appendChild(forge);
          badge.preview = true;
          forge.remove();
          parent.appendChild(forge);
          const reconnected = forge.preview;
          badge.preview = before;
          return {initial, connected, updated, disconnected, reconnected};
        }""")
        assert result == {"initial": True, "connected": True, "updated": False, "disconnected": False, "reconnected": True}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)

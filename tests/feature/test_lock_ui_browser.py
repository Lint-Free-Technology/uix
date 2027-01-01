"""Lock access failures and policy selection in Home Assistant's frontend."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario


@pytest.mark.usefixtures("ha_lock_file")
@pytest.mark.parametrize("role", ["admin", "user"])
@pytest.mark.parametrize("lock", [
    {"secure_locks": "missing_lock"},
    {"secure_locks": "test_pin", "locks": []},
    {"backend_locks": "test_pin"},
    {"locks": [{"admins": True, "code": None}], "permissive": True},
    {"locks": [{"admins": True, "pin": None}], "permissive": True},
])
def test_invalid_lock_shows_role_specific_error(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, role, lock):
    scenario = {"id": "invalid_lock_real", "view_path": "invalid-lock-real", "user": role, "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", **lock}]},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            overlay = page.locator("[data-uix-forge-lock-id]").first
            overlay.wait_for(state="visible", timeout=15000)
            overlay.click()
            if role == "admin":
                page.get_by_text("Check the lock configuration and connection to Home Assistant. If a Foundry or Broker lock uses !secret, move it to a secure lock.", exact=True).wait_for(timeout=15000)
            else:
                page.get_by_text("Contact your administrator.", exact=True).wait_for(timeout=15000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)

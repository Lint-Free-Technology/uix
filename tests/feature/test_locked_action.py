"""End-to-end coverage for frontend and backend locked actions."""

import time

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario

pytestmark = pytest.mark.usefixtures("ha_lock_file")


@pytest.mark.parametrize("user_role", ["admin", "user"])
def test_spark_confirmation_template_renders_for_user_roles(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, user_role):
    scenario = {
        "id": "backend_templated_confirmation",
        "view_path": "backend-templated-confirmation",
        "user": user_role,
        "card": {
            "type": "custom:uix-forge",
            "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", "secure_locks": "test_templated_confirmation"}]},
            "element": {"type": "tile", "entity": "input_boolean.test_boolean"},
        },
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            page.locator("[data-uix-forge-lock-id]").first.click()
            page.get_by_role("button", name="OK", exact=True).wait_for(timeout=10000)
            dialog = page.get_by_role("dialog").last.aria_snapshot()
            assert "Hello" in dialog
            assert "Test Boolean" in dialog
            page.get_by_role("button", name="OK", exact=True).click()
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_spark_confirmation_template_error_is_reported(ha, ha_scenario_page, ha_url, ha_lovelace_url_path):
    scenario = {
        "id": "backend_invalid_confirmation",
        "view_path": "backend-invalid-confirmation",
        "user": "user",
        "card": {
            "type": "custom:uix-forge",
            "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", "secure_locks": "test_invalid_confirmation"}]},
            "element": {"type": "tile", "entity": "light.bed_light"},
        },
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            with page.expect_console_message(predicate=lambda msg: "Failed to render lock confirmation template" in msg.text, timeout=10000) as event:
                page.locator("[data-uix-forge-lock-id]").first.click()
            assert "missing" in event.value.text
            assert page.get_by_role("button", name="OK", exact=True).count() == 0
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize("lock_mode", ["frontend", "backend"])
def test_locked_action_runs_after_confirmation(ha, ha_page, ha_url, ha_lovelace_url_path, lock_mode):
    lock_config = ({"locks": [{"admins": True, "confirmation": {"title": "Second Lock"}}]}
                   if lock_mode == "frontend" else {"secure_locks": "test_second"})
    scenario = {
        "id": "backend_locked_action",
        "view_path": "backend-locked-action",
        "card": {
            "type": "tile",
            "entity": "input_boolean.test_boolean",
            "tap_action": {
                "action": "fire-dom-event",
                "uix": {"action": "locked_action", "data": {
                    **lock_config,
                    "locked_action": {"action": "perform-action", "perform_action": "input_boolean.turn_on",
                                      "target": {"entity_id": "input_boolean.test_boolean"}},
                }},
            },
        },
    }
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        goto_scenario(ha_page, ha_url, ha_lovelace_url_path, scenario["view_path"])
        ha_page.locator("hui-tile-card ha-card").first.click()
        ha_page.get_by_text("Second Lock", exact=True).wait_for()
        assert ha.api("GET", "states/input_boolean.test_boolean").json()["state"] == "off"
        ha_page.get_by_role("button", name="OK", exact=True).click()
        for _ in range(40):
            if ha.api("GET", "states/input_boolean.test_boolean").json()["state"] == "on":
                break
            time.sleep(.05)
        assert ha.api("GET", "states/input_boolean.test_boolean").json()["state"] == "on"
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})


@pytest.mark.parametrize("user_role", ["admin", "user"])
def test_dynamic_spark_refreshes_when_home_assistant_state_changes(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, user_role):
    scenario = {
        "id": "backend_dynamic_lock",
        "view_path": "backend-dynamic-lock",
        "user": user_role,
        "card": {
            "type": "custom:uix-forge",
            "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", "secure_locks": "test_first"}]},
            "element": {"type": "tile", "entity": "light.bed_light"},
        },
    }
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            overlay = page.locator("[data-uix-forge-lock-id]").first
            overlay.wait_for(state="attached", timeout=10000)
            overlay.wait_for(state="hidden", timeout=10000)
            assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
            overlay.wait_for(state="visible", timeout=10000)
            assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
            overlay.wait_for(state="hidden", timeout=10000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})

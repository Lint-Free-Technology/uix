"""Card styling through Home Assistant's actual card wrappers."""

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


def test_native_card_styling_is_not_applied_twice(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "card_wrapper_styling", "view_path": "card-wrapper-styling", "card": {
        "type": "tile", "entity": "light.bed_light", "uix": {"style": "ha-card { color: rgb(255, 0, 0) !important; }"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        card = ha_page.locator("hui-tile-card").first
        card.wait_for(state="attached", timeout=15000)
        surface = card.locator("ha-card").first
        ha_page.wait_for_function("el => getComputedStyle(el).color === 'rgb(255, 0, 0)'", arg=surface.element_handle(), timeout=15000)
        result = card.evaluate("""el => {
          const card = el.shadowRoot.querySelector('ha-card');
          return {ownerCount: el._uix?.length ?? 0, surfaceCount: card._uix?.length ?? 0,
            wrapper: el.parentElement?.localName, outerWrapper: el.parentElement?.parentElement?.localName};
        }""")
        assert result["ownerCount"] == 1
        assert result["surfaceCount"] == 0
        assert result["wrapper"] == "hui-card" or (result["wrapper"] == "ha-skeleton-overlay" and result["outerWrapper"] == "hui-card")
    finally:
        clear_scenario(ha, ha_lovelace_url_path)

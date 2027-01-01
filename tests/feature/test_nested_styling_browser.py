"""Nested UIX styling after Home Assistant wrapper updates."""

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


def test_nested_style_is_restored_after_card_wrapper_update(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "nested_style_rebuild", "view_path": "nested-style-rebuild", "card": {
        "type": "tile", "entity": "light.bed_light", "features": [{"type": "light-brightness"}],
        "features_position": "inline", "uix": {"style": {
            "hui-card-features $$ ha-control-slider $": ".slider-track-bar { background-color: rgb(255, 0, 0) !important; }",
        }},
    }}
    assert ha.api("POST", "services/light/turn_on", json={"entity_id": "light.bed_light"}).ok
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        slider = ha_page.locator("hui-tile-card ha-control-slider").first
        slider.wait_for(state="attached", timeout=15000)
        track = slider.locator(".slider-track-bar")
        ha_page.wait_for_function("el => getComputedStyle(el).backgroundColor === 'rgb(255, 0, 0)'", arg=track.element_handle(), timeout=15000)
        initial = slider.evaluate("""el => {
          const node = el.shadowRoot.querySelector('uix-node');
          let current = el;
          while (current && current.localName !== 'hui-card') current = current.parentNode || current.host;
          window.nestedStyleTest = {slider: el, wrapper: current};
          if (node) node.remove();
          return {hadNode: !!node, hasWrapper: !!current};
        }""")
        assert initial == {"hadNode": True, "hasWrapper": True}
        ha_page.evaluate("window.nestedStyleTest.wrapper.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}))")
        ha_page.wait_for_function("() => !!window.nestedStyleTest.slider.shadowRoot.querySelector('uix-node')", timeout=15000)
        assert track.evaluate("el => getComputedStyle(el).backgroundColor") == "rgb(255, 0, 0)"
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
        ha.api("POST", "services/light/turn_off", json={"entity_id": "light.bed_light"})

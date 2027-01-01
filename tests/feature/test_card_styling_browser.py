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


def test_custom_card_wrappers_keep_legacy_styling(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('ha-card')", timeout=15000)
    ha_page.evaluate("""() => {
      if (!customElements.get('uix-wrapper-regression')) {
        customElements.define('uix-wrapper-regression', class extends HTMLElement {
          constructor() {
            super();
            this.config = {type: 'custom:wrapper-regression', uix: {style: 'ha-card { color: rgb(0, 128, 0) !important; }'}};
            this.attachShadow({mode: 'open'}).appendChild(document.createElement('ha-card'));
          }
        });
      }
      for (const kind of ['div', 'skeleton']) {
        const wrapper = document.createElement(kind === 'div' ? 'div' : 'ha-skeleton-overlay');
        wrapper.id = `uix-wrapper-${kind}`;
        wrapper.appendChild(document.createElement('uix-wrapper-regression'));
        document.body.appendChild(wrapper);
      }
    }""")
    for kind in ["div", "skeleton"]:
        host = ha_page.locator(f"#uix-wrapper-{kind} uix-wrapper-regression")
        ha_page.wait_for_function("el => el._uix?.length > 0 && el.shadowRoot.querySelector('ha-card')._uix === el._uix", arg=host.element_handle(), timeout=15000)
        assert host.evaluate("el => el._uix.length") == 1
        ha_page.wait_for_function("el => getComputedStyle(el.shadowRoot.querySelector('ha-card')).color === 'rgb(0, 128, 0)'", arg=host.element_handle(), timeout=15000)


def test_unconfigured_custom_card_gets_generic_patch_when_enabled(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('ha-card')", timeout=15000)
    ha_page.evaluate("""() => {
      window.uixCoordinator.setAlwaysPatchHaCardOverride(true);
      const host = document.createElement('div');
      host.id = 'uix-generic-card-probe';
      host.attachShadow({mode: 'open'}).appendChild(document.createElement('ha-card'));
      document.body.appendChild(host);
    }""")
    try:
        host = ha_page.locator("#uix-generic-card-probe")
        ha_page.wait_for_function("el => el.shadowRoot.querySelector('ha-card').classList.contains('type-generic-card')", arg=host.element_handle(), timeout=15000)
        assert host.evaluate("el => el._uix === undefined")
    finally:
        ha_page.evaluate("window.uixCoordinator.setAlwaysPatchHaCardOverride(null)")


def test_ha_card_patch_skips_both_native_wrapper_shapes(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('ha-card') && customElements.get('hui-card')", timeout=15000)
    result = ha_page.evaluate("""async () => {
      window.uixCoordinator.setAlwaysPatchHaCardOverride(true);
      if (!customElements.get('uix-native-wrapper-probe')) {
        customElements.define('uix-native-wrapper-probe', class extends HTMLElement {
          constructor() {
            super();
            this.config = {type: 'custom:probe', uix: {style: 'ha-card {color: red} '}};
            this.attachShadow({mode: 'open'}).appendChild(document.createElement('ha-card'));
          }
        });
      }
      const out = [];
      for (const skeleton of [false, true]) {
        const wrapper = document.createElement('hui-card');
        const middle = skeleton ? document.createElement('ha-skeleton-overlay') : wrapper;
        if (skeleton) wrapper.appendChild(middle);
        const host = document.createElement('uix-native-wrapper-probe');
        middle.appendChild(host);
        document.body.appendChild(wrapper);
        const card = host.shadowRoot.querySelector('ha-card');
        await card.updateComplete;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        out.push({ownerCount: host._uix?.length ?? 0, cardCount: card._uix?.length ?? 0, wrapper: host.parentElement.localName});
        wrapper.remove();
      }
      window.uixCoordinator.setAlwaysPatchHaCardOverride(null);
      return out;
    }""")
    assert result == [
        {"ownerCount": 0, "cardCount": 0, "wrapper": "hui-card"},
        {"ownerCount": 0, "cardCount": 0, "wrapper": "ha-skeleton-overlay"},
    ]

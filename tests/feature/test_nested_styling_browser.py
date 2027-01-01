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


def test_wrapper_update_listeners_follow_real_node_lifecycle(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('uix-node')", timeout=15000)
    result = ha_page.evaluate("""async () => {
      const root = document.createElement('div');
      const card = document.createElement('hui-card');
      const badge = document.createElement('hui-badge');
      card.addEventListener('card-updated', event => event.stopPropagation());
      badge.addEventListener('badge-updated', event => event.stopPropagation());
      const unrelated = document.createElement('div');
      const target = document.createElement('div'); target.className = 'uix-test-target';
      const node = document.createElement('uix-node');
      node._fixed_styles = {'.uix-test-target': 'color: red'};
      root.append(card, badge, unrelated, target, node);
      document.body.appendChild(root);
      await node.refresh();
      let calls = 0;
      const refresh = node.refresh.bind(node);
      node.refresh = () => { calls++; return refresh(); };
      card.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
      await Promise.resolve();
      const afterCard = calls;
      badge.dispatchEvent(new Event('badge-updated', {bubbles: true, composed: true}));
      await Promise.resolve();
      const afterBadge = calls;
      unrelated.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
      await Promise.resolve();
      const afterUnrelated = calls;
      node.remove();
      const afterRemove = calls;
      card.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
      await Promise.resolve();
      const afterDetachedEvent = calls;
      root.remove();
      return {afterCard, afterBadge, afterUnrelated, afterRemove, afterDetachedEvent, detachedRoot: node._wrapperUpdateRoot?.localName ?? null};
    }""")
    assert result["afterCard"] == 1
    assert result["afterBadge"] == 2
    assert result["afterUnrelated"] == 2
    assert result["afterDetachedEvent"] == result["afterRemove"]
    assert result["detachedRoot"] is None


def test_stale_style_pass_cannot_attach_after_detach_or_reconnect(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('uix-node')", timeout=15000)
    result = ha_page.evaluate("""async () => {
      const makeRoot = id => {
        const root = document.createElement('div'); root.id = id;
        const target = document.createElement('div'); target.className = 'uix-test-target';
        root.appendChild(target); document.body.appendChild(root); return root;
      };
      const first = makeRoot('first-uix-parent');
      const second = makeRoot('second-uix-parent');
      const node = document.createElement('uix-node');
      node._fixed_styles = {'.uix-test-target': 'color: red'};
      first.appendChild(node);
      await node.refresh();
      let releaseOld;
      node.uix_children = {old: new Promise(resolve => { releaseOld = resolve; })};
      const pendingDetach = node.refresh();
      node.remove();
      releaseOld([]);
      await pendingDetach;
      const detachedRoot = node._wrapperUpdateRoot?.id ?? null;
      first.appendChild(node);
      node.uix_children = {};
      await node.refresh();
      let releaseStale;
      node.uix_children = {old: new Promise(resolve => { releaseStale = resolve; })};
      const stale = node.refresh();
      node.remove();
      second.appendChild(node);
      node.uix_children = {};
      await node.refresh();
      const beforeRelease = node._wrapperUpdateRoot?.id ?? null;
      releaseStale([]);
      await stale;
      const afterRelease = node._wrapperUpdateRoot?.id ?? null;
      node.remove(); first.remove(); second.remove();
      return {detachedRoot, beforeRelease, afterRelease};
    }""")
    assert result == {"detachedRoot": None, "beforeRelease": "second-uix-parent", "afterRelease": "second-uix-parent"}

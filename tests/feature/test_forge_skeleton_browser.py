"""Forge skeleton loading with Home Assistant template subscriptions."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


@pytest.mark.parametrize("mold", ["card", "badge", "badge_as_card", "row_as_card", "card_as_badge", "row_as_badge"])
@pytest.mark.parametrize("hidden", [False, True])
def test_forge_releases_skeleton_after_template_result(ha, ha_page, ha_url, ha_lovelace_url_path, mold, hidden):
    element = {"entity": "light.bed_light", "name": "{{ 'Ready' }}{#uix_skeleton_probe#}"}
    if mold in {"card", "card_as_badge"}:
        element["type"] = "tile"
    elif mold in {"badge", "badge_as_card"}:
        element["type"] = "entity"
    config = {"type": "custom:uix-forge", "forge": {"mold": mold, "hidden": hidden}, "element": element}
    ha_page.goto(f"{ha_url}/home")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && document.querySelector('home-assistant')?.hass?.connection && customElements.get('uix-forge') && customElements.get('ha-skeleton-overlay') && customElements.get('ha-skeleton')", timeout=15000)
    ha_page.evaluate("""config => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      const subscribe = original.bind(connection);
      window.uixSkeletonTest = {connection, original, released: false};
      window.uixSkeletonPending = [];
      connection.subscribeMessage = (callback, message, ...args) => {
        if (message.type !== 'render_template' || !message.template?.includes('uix_skeleton_probe')) {
          return subscribe(callback, message, ...args);
        }
        return subscribe(result => {
          if (window.uixSkeletonTest.released) callback(result);
          else window.uixSkeletonPending.push(() => callback(result));
        }, message, ...args);
      };
      const overlay = document.createElement('ha-skeleton-overlay');
      overlay.id = 'uix-skeleton-test-overlay';
      const forge = document.createElement('uix-forge');
      forge.hass = document.querySelector('home-assistant').hass;
      overlay.appendChild(forge);
      document.body.appendChild(overlay);
      forge.setConfig(config);
    }""", config)
    forge = ha_page.locator("#uix-skeleton-test-overlay uix-forge")
    try:
        ha_page.wait_for_function("() => window.uixSkeletonPending.length > 0", timeout=15000)
        ha_page.wait_for_function("el => !el.templatesReady", arg=forge.element_handle(), timeout=15000)
        if mold == "card" and not hidden:
            lifecycle = forge.evaluate("""el => {
              const wrapper = el.parentElement;
              window.skeletonEvents = [];
              el.addEventListener('skeleton-loading', event => window.skeletonEvents.push({loading: event.detail.loading, bubbles: event.bubbles, composed: event.composed}));
              const before = wrapper._loadingSources.has(el);
              el.remove();
              const detached = wrapper._loadingSources.has(el);
              wrapper.append(el);
              const reconnected = wrapper._loadingSources.has(el);
              return {before, detached, reconnected};
            }""")
            assert lifecycle == {"before": True, "detached": False, "reconnected": True}
        state = forge.evaluate("""el => ({loading: el.isSkeletonLoading, templatesReady: el.templatesReady,
          initializationFailed: el._initializationFailed, skeletonRegistered: !!customElements.get('ha-skeleton'),
          wrapperHidden: !!el.forgedElement?.hidden, moldHidden: el.mold?.hidden(), configHidden: el.forgeConfig?.hidden})""")
        assert state["loading"] is (not hidden), state
        assert forge.evaluate("el => el.hidden") is hidden
        ha_page.evaluate("() => {window.uixSkeletonTest.released = true; window.uixSkeletonPending.splice(0).forEach(release => release());}")
        ha_page.wait_for_function("el => el.templatesReady && !el.isSkeletonLoading", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate("el => !!el.forgedElement") is True
        if mold == "card" and not hidden:
            ha_page.wait_for_function("el => !el.parentElement._loadingSources.has(el)", arg=forge.element_handle(), timeout=15000)
            assert ha_page.evaluate("window.skeletonEvents") == [
                {"loading": True, "bubbles": True, "composed": True},
                {"loading": False, "bubbles": True, "composed": True},
            ]
    finally:
        ha_page.evaluate("() => {const t=window.uixSkeletonTest; if (t) t.connection.subscribeMessage=t.original; document.getElementById('uix-skeleton-test-overlay')?.remove();}")


@pytest.mark.parametrize(("grid", "expected"), [
    ({"rows": "3", "columns": "full"}, {"rows": 3, "columns": "full"}),
    ('{"rows":4,"columns":12}', {"rows": 4, "columns": 12}),
])
def test_forge_grid_options_reach_home_assistant(ha, ha_page, ha_url, ha_lovelace_url_path, grid, expected):
    scenario = {"id": "forge_grid_real", "view_path": "forge-grid-real", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card", "grid_options": grid},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate("el => el.getGridOptions()") == expected
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_unresolved_grid_options_use_home_assistant_defaults(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "forge_grid_pending", "view_path": "forge-grid-pending", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card"},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          const original = el.forgeConfig;
          el.forgeConfig = {...original, grid_options: {rows: '{{ waiting }}', columns: 9, min_rows: '2'}};
          const partial = el.getGridOptions();
          el.forgeConfig = {...original, grid_options: '{{ unresolved }}'};
          const unresolved = el.getGridOptions();
          el.forgeConfig = original;
          return {partial, unresolved};
        }""")
        assert result == {"partial": {"rows": 2, "columns": 9, "min_rows": 2}, "unresolved": {"rows": 2, "columns": 6}}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_invalid_forge_reconfiguration_does_not_leave_loading_skeleton(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "forge_error_real", "view_path": "forge-error-real", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card"},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          try {
            el.setConfig({type: 'custom:uix-forge', forge: {mold: 'card', macros: 'invalid'}, element: {type: 'tile', entity: 'light.bed_light'}});
            return {error: null, hidden: el.hidden, loading: el.isSkeletonLoading};
          } catch (error) {
            return {error: error.message, hidden: el.hidden, loading: el.isSkeletonLoading};
          }
        }""")
        assert "macros must be an object" in result["error"]
        assert result["hidden"] is True
        assert result["loading"] is False
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize("mold", ["card", "badge"])
def test_forge_retries_sparks_for_wrapper_updates(ha, ha_page, ha_url, ha_lovelace_url_path, mold):
    element = {"type": "tile" if mold == "card" else "entity", "entity": "light.bed_light"}
    config = {"type": "custom:uix-forge", "forge": {"mold": mold}, "element": element}
    scenario = {"id": "forge_wrapper_updates", "view_path": "forge-wrapper-updates"}
    if mold == "badge":
        scenario["dashboard"] = {"views": [{"type": "sections", "path": "forge-wrapper-updates", "title": "Forge", "badges": [config]}]}
    else:
        scenario["card"] = config
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady && !!el.forgedElement", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""async el => {
          const wrapper = el.forgedElement;
          let calls = 0;
          const updated = el._sparkController.updated.bind(el._sparkController);
          el._sparkController.updated = (...args) => { calls++; return updated(...args); };
          const nested = document.createElement('hui-card');
          const unrelated = document.createElement('div');
          wrapper.append(nested, unrelated);
          nested.addEventListener('card-updated', event => event.stopPropagation());
          const type = wrapper.localName === 'hui-badge' ? 'badge-updated' : 'card-updated';
          wrapper.dispatchEvent(new Event(type, {bubbles: true, composed: true}));
          const direct = calls;
          nested.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
          const fromNested = calls;
          unrelated.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
          const ignored = calls;
          el.templatesReady = false;
          wrapper.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
          const pending = calls;
          el.templatesReady = true;
          el.forgedElement = document.createElement('div');
          wrapper.dispatchEvent(new Event('card-updated', {bubbles: true, composed: true}));
          const stale = calls;
          el.forgedElement = wrapper;
          nested.remove(); unrelated.remove();
          return {direct, fromNested, ignored, pending, stale};
        }""")
        assert result == {"direct": 1, "fromNested": 2, "ignored": 2, "pending": 2, "stale": 2}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize("operation", ["setConfig", "refreshForgeTemplates"])
@pytest.mark.parametrize(("failure", "error"), [
    ("foundry", "not found"),
    ("layered", "layered configuration requires element_base.type"),
])
def test_invalid_foundry_or_layered_config_releases_loading(ha, ha_page, ha_url, ha_lovelace_url_path, operation, failure, error):
    scenario = {"id": "forge_failure_real", "view_path": "forge-failure-real", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card"},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""async (el, args) => {
          const config = args.failure === 'foundry'
            ? {type: 'custom:uix-forge', foundry: 'uix_missing_foundry'}
            : {type: 'custom:uix-forge', forge: {mold: 'card'}, element_base: {name: 'missing type'}, element: {name: 'override'}};
          let message = null;
          try {
            if (args.operation === 'setConfig') el.setConfig(config);
            else { el.config = config; el.refreshForgeTemplates(); }
          } catch (e) { message = e.message; }
          await el.updateComplete;
          return {message, failed: el._initializationFailed, inflight: el._refreshForgeTemplatesInFlight, hidden: el.hidden, loading: el.isSkeletonLoading,
            wrapperLoading: el.parentElement?._loadingSources?.has(el) ?? false};
        }""", {"operation": operation, "failure": failure})
        assert error.lower() in result["message"].lower()
        assert result["failed"] is True
        assert result["inflight"] is False
        assert result["hidden"] is True
        assert result["loading"] is False
        assert result["wrapperLoading"] is False
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_row_mold_does_not_offer_skeleton_while_loading(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "forge_row_skeleton", "view_path": "forge-row-skeleton", "card": {
        "type": "entities", "entities": [{"type": "custom:uix-forge", "forge": {"mold": "row"}, "element": {"entity": "light.bed_light"}}],
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady && !!el.forgedElement", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          el.templatesReady = false;
          const result = {mold: el.mold.type, loading: el.isSkeletonLoading, hidden: el.hidden};
          el.templatesReady = true;
          return result;
        }""")
        assert result == {"mold": "row", "loading": False, "hidden": True}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize("mold", ["card", "badge", "badge_as_card", "row_as_card", "card_as_badge", "row_as_badge"])
def test_forge_refresh_keeps_existing_element_and_respects_visibility(ha, ha_page, ha_url, ha_lovelace_url_path, mold):
    element = {"entity": "light.bed_light"}
    if mold in {"card", "card_as_badge"}:
        element["type"] = "tile"
    elif mold in {"badge", "badge_as_card"}:
        element["type"] = "entity"
    config = {"type": "custom:uix-forge", "forge": {"mold": mold}, "element": element}
    scenario = {"id": "forge_existing_element", "view_path": "forge-existing-element"}
    if mold in {"badge", "card_as_badge", "row_as_badge"}:
        scenario["dashboard"] = {"views": [{"type": "sections", "path": "forge-existing-element", "title": "Forge", "badges": [config]}]}
    else:
        scenario["card"] = config
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady && !!el.forgedElement", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          const wrapper = el.forgedElement;
          const originalConfig = el.forgeConfig;
          el.templatesReady = false;
          const loading = el.isSkeletonLoading;
          const retained = el.render().values.includes(wrapper);
          wrapper.hidden = true;
          const hiddenElement = el.isSkeletonLoading;
          wrapper.hidden = false;
          el.forgeConfig = {...originalConfig, hidden: '{{ unresolved }}'};
          const unresolvedHidden = el.isSkeletonLoading;
          el.forgeConfig = originalConfig;
          el.templatesReady = true;
          return {loading, retained, hiddenElement, unresolvedHidden};
        }""")
        assert result == {"loading": True, "retained": True, "hiddenElement": False, "unresolvedHidden": False}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_deferred_foundry_failure_hides_forge_after_mold_is_created(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && customElements.get('uix-forge')", timeout=15000)
    result = ha_page.evaluate("""() => {
      const coordinator = window.uixCoordinator;
      const foundries = coordinator._foundries;
      const ready = coordinator.ready;
      const el = document.createElement('uix-forge');
      try {
        coordinator._foundries = {};
        coordinator.ready = false;
        el.setConfig({type: 'custom:uix-forge', foundry: 'uix-delayed-foundry', entities: {not: 'an array'}});
        const pending = !el.mold;
        document.body.appendChild(el);
        coordinator._foundries = {'uix-delayed-foundry': {forge: {mold: 'card'}, element: {type: 'tile', entity: 'light.bed_light'}}};
        coordinator.ready = true;
        window.dispatchEvent(new Event('uix-foundries-updated'));
        return {pending, hasMold: !!el.mold, failed: el._initializationFailed, hidden: el.hidden, loading: el.isSkeletonLoading};
      } finally {
        el.remove();
        coordinator._foundries = foundries;
        coordinator.ready = ready;
      }
    }""")
    assert result == {"pending": True, "hasMold": True, "failed": True, "hidden": True, "loading": False}


def test_forge_skeleton_falls_back_when_unavailable_or_initialization_failed(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "forge_skeleton_unavailable", "view_path": "forge-skeleton-unavailable", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card"}, "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady && !!el.forgedElement", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          const get = customElements.get;
          el.templatesReady = false;
          const available = el.isSkeletonLoading;
          try {
            customElements.get = function(name) { return name === 'ha-skeleton' ? undefined : get.call(this, name); };
            const unavailable = el.isSkeletonLoading;
            el._initializationFailed = true;
            customElements.get = get;
            const failed = el.isSkeletonLoading;
            return {available, unavailable, failed};
          } finally {
            customElements.get = get;
            el._initializationFailed = false;
            el.templatesReady = true;
          }
        }""")
        assert result == {"available": True, "unavailable": False, "failed": False}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_pending_foundry_preview_updates_are_safe_before_mold_exists(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!customElements.get('uix-forge')", timeout=15000)
    result = ha_page.evaluate("""() => {
      const coordinator = window.uixCoordinator;
      const ready = coordinator.ready, foundries = coordinator._foundries;
      const forge = document.createElement('uix-forge');
      try {
        coordinator.ready = false; coordinator._foundries = {};
        forge.setConfig({type:'custom:uix-forge', foundry:'not-yet-loaded'});
        forge.hass = document.querySelector('home-assistant').hass;
        const hidden = forge.hidden, grid = forge.getGridOptions();
        const errors = [];
        try {forge.updated(new Map([['hass', undefined]]));} catch (e) {errors.push(String(e));}
        try {forge.updated(new Map([['preview', undefined]]));} catch (e) {errors.push(String(e));}
        try {forge.refreshForge(['hidden']);} catch (e) {errors.push(String(e));}
        return {hidden, grid, errors, hasMold:!!forge.mold};
      } finally {
        if (forge._foundryUpdateListener) window.removeEventListener('uix-foundries-updated', forge._foundryUpdateListener);
        coordinator._foundries = foundries; coordinator.ready = ready;
        forge.remove();
      }
    }""")
    assert result == {'hidden': True, 'grid': {}, 'errors': [], 'hasMold': False}

from __future__ import annotations

import subprocess
from pathlib import Path

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario, reset_theme, set_theme


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_dashboard_panel_context_follows_real_navigation(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {
        "id": "panel_context_navigation", "view_path": "panel-context-navigation",
        "card": {
            "type": "entities", "title": "Panel context", "entities": ["light.bed_light"],
            "uix": {"style": "ha-card { --test-panel-path: '{{ panel.fullUrlPath }}'; --test-panel-view: '{{ panel.viewUrlPath }}'; }"},
        },
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        card = ha_page.locator("hui-entities-card ha-card").first
        card.wait_for(timeout=15000)
        handle = card.element_handle()
        ha_page.wait_for_function("el => getComputedStyle(el).getPropertyValue('--test-panel-view').includes('panel-context-navigation')", arg=handle)
        values = card.evaluate("el => ({path: getComputedStyle(el).getPropertyValue('--test-panel-path').trim(), view: getComputedStyle(el).getPropertyValue('--test-panel-view').trim()})")
        assert values["path"].strip("'\"") == f"{ha_lovelace_url_path}/{scenario['view_path']}"
        assert values["view"].strip("'\"") == scenario["view_path"]
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_dashboard_panel_context_tracks_global_theme(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "panel_context_theme", "view_path": "panel-context-theme", "card": {
        "type": "entities", "entities": ["light.bed_light"],
        "uix": {"style": "ha-card { --test-panel-theme: '{{ panel.globalTheme }}'; }"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        card = ha_page.locator("hui-entities-card ha-card").first
        card.wait_for(timeout=15000)
        set_theme(ha, "uix-custom-panel-theme")
        ha_page.wait_for_function("el => getComputedStyle(el).getPropertyValue('--test-panel-theme').includes('uix-custom-panel-theme')", arg=card.element_handle(), timeout=15000)
        assert card.evaluate("el => getComputedStyle(el).getPropertyValue('--test-panel-theme').trim()").strip("'\"") == "uix-custom-panel-theme"
    finally:
        reset_theme(ha)
        clear_scenario(ha, ha_lovelace_url_path)


def test_embedded_panel_context_follows_real_theme_updates(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(REPO_ROOT / "node_modules/.bin/esbuild"), "tests/fixtures/panel-context-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixPanelContextTest",
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready", timeout=15000)
    ha_page.evaluate("""() => {
      window.uixCoordinator.setStyleFramePanelsOverride(true);
      history.pushState(null, '', '/test-custom-panel');
      window.dispatchEvent(new Event('location-changed'));
    }""")
    handle = ha_page.locator("ha-panel-custom iframe").first.element_handle(timeout=15000)
    ha_page.wait_for_function("frame => !!frame.contentWindow?.uixFrameOptions?.hass && !!frame.contentDocument?.querySelector('test-custom-panel')", arg=handle, timeout=15000)
    frame = handle.content_frame()
    frame.add_script_tag(content=script)
    frame.evaluate("window.dispatchEvent(new Event('uix-bootstrap'))")
    state = frame.evaluate("() => UixPanelContextTest.getPanelState()")
    assert "globalTheme" in state["panel"]
    frame.evaluate("""() => {
      window.testPanelUpdates = 0;
      document.addEventListener('uix-update', event => { if (event.detail?.variablesChanged) window.testPanelUpdates++; });
    }""")
    try:
        set_theme(ha, "uix-custom-panel-theme")
        frame.wait_for_function("() => UixPanelContextTest.getKnownPanelState().panel.globalTheme === 'uix-custom-panel-theme'", timeout=15000)
        assert frame.evaluate("UixPanelContextTest.getKnownPanelState().panel.globalTheme") == "uix-custom-panel-theme"
        before = frame.evaluate("window.testPanelUpdates")
        assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
        frame.wait_for_function("() => window.uixFrameOptions.hass.states['input_boolean.test_boolean']?.state === 'on'", timeout=15000)
        frame.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert frame.evaluate("window.testPanelUpdates") == before
    finally:
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})
        reset_theme(ha)





def test_panel_context_follows_real_profile_language_change(ha_page, ha_url):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/profile/localization')
    language = ha_page.get_by_role('button', name='Language English')
    language.wait_for(timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("window.dispatchEvent(new Event('uix-bootstrap'))")
    ha_page.evaluate('UixPanelContextTest.getPanelState()')
    initial = ha_page.evaluate("UixPanelContextTest.getKnownPanelState().panel.panelTitle")
    changed = False
    try:
        language.click()
        ha_page.get_by_role('textbox', name='Language').fill('Français')
        ha_page.get_by_role('option', name='Français French').click()
        changed = True
        ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.language === 'fr'", timeout=15000)
        ha_page.wait_for_function("initial => document.querySelector('home-assistant').hass.localize('panel.profile') !== initial", arg=initial, timeout=15000)
        ha_page.wait_for_function("() => UixPanelContextTest.getKnownPanelState().panel.panelTitle === document.querySelector('home-assistant').hass.localize('panel.profile')", timeout=15000)
        translated = ha_page.evaluate("UixPanelContextTest.getKnownPanelState().panel.panelTitle")
        assert translated == 'Profil' and translated != initial
    finally:
        if changed:
            ha_page.goto(f'{ha_url}/profile/localization')
            ha_page.get_by_role('button', name='Langue Français').click()
            ha_page.get_by_role('textbox', name='Langue').fill('English')
            ha_page.get_by_role('option', name='English anglais', exact=True).click()
            ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.language === 'en'", timeout=15000)


def test_late_panel_context_cannot_overwrite_newer_state(ha_page, ha_url):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/profile/localization')
    panel = ha_page.locator('ha-panel-profile').first
    panel.wait_for(state='attached', timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("window.dispatchEvent(new Event('uix-bootstrap'))")
    ha_page.evaluate('UixPanelContextTest.getPanelState()')
    panel.evaluate("""el => {
      const native = customElements.whenDefined;
      window.panelRace = {el, native, originalPanel: el.panel, held: false};
      customElements.whenDefined = function(name) {
        const ready = native.call(this, name);
        if (name === 'home-assistant' && !window.panelRace.held && new Error().stack.includes('hass_base_el')) {
          window.panelRace.held = true;
          return ready.then(value => new Promise(resolve => { window.panelRace.release = () => resolve(value); }));
        }
        return ready;
      };
      el.panel = {...el.panel, icon: 'mdi:old'};
      window.dispatchEvent(new Event('location-changed'));
      window.panelRace.old = UixPanelContextTest.getPanelState();
    }""")
    try:
        ha_page.wait_for_function("() => !!window.panelRace.release", timeout=10000)
        ha_page.evaluate("""() => {
          window.panelRace.el.panel = {...window.panelRace.originalPanel, icon:'mdi:new'};
          window.dispatchEvent(new Event('location-changed'));
        }""")
        ha_page.wait_for_function("() => UixPanelContextTest.getKnownPanelState().panel.panelIcon === 'mdi:new'", timeout=10000)
        ha_page.evaluate("""() => {
          window.panelRace.el.panel = {...window.panelRace.originalPanel, icon:'mdi:old'};
          window.panelRace.release();
        }""")
        old = ha_page.evaluate("window.panelRace.old")
        assert old['panel']['panelIcon'] == 'mdi:old'
        assert ha_page.evaluate("UixPanelContextTest.getKnownPanelState().panel.panelIcon") == 'mdi:new'
    finally:
        ha_page.evaluate("""() => { const t=window.panelRace; if (t) { customElements.whenDefined=t.native; t.el.panel=t.originalPanel; t.release?.(); } }""")


def test_root_panel_context_tracks_real_view_theme_hash_and_ignores_state_updates(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    scenario = {'id': 'panel_context_details', 'view_path': 'panel-details', 'dashboard': {'views': [
        {'title': 'Kitchen', 'path': 'panel-details', 'theme': 'uix-custom-panel-theme', 'type': 'sections', 'sections': []},
        {'title': 'Lounge', 'path': 'panel-lounge', 'type': 'sections', 'sections': []},
    ]}}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/panel-details#details")
        ha_page.locator('hui-root').first.wait_for(state='attached', timeout=15000)
        ha_page.add_script_tag(content=script)
        ha_page.evaluate("window.dispatchEvent(new Event('uix-bootstrap'))")
        state = ha_page.evaluate('UixPanelContextTest.getPanelState()')
        assert state['hash'] == 'details'
        assert state['panel']['viewTitle'] == 'Kitchen'
        assert state['panel']['theme'] == 'uix-custom-panel-theme'
        assert state['panel']['fullUrlPath'] == f'{ha_lovelace_url_path}/panel-details'
        ha_page.evaluate("""() => {
          window.panelStateUpdates = 0;
          document.addEventListener('uix-update', event => {if (event.detail?.variablesChanged) window.panelStateUpdates++;});
        }""")
        assert ha.api('POST', 'services/input_boolean/turn_on', json={'entity_id': 'input_boolean.test_boolean'}).ok
        ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.states['input_boolean.test_boolean']?.state === 'on'", timeout=15000)
        ha_page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert ha_page.evaluate('window.panelStateUpdates') == 0
        ha_page.evaluate("""path => {history.pushState(null, '', path); window.dispatchEvent(new Event('location-changed'));}""", f'/{ha_lovelace_url_path}/panel-lounge')
        ha_page.wait_for_function("() => UixPanelContextTest.getKnownPanelState().panel.viewTitle === 'Lounge'", timeout=15000)
        assert ha_page.evaluate('UixPanelContextTest.getKnownPanelState().panel.fullUrlPath') == f'{ha_lovelace_url_path}/panel-lounge'
    finally:
        ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'})
        clear_scenario(ha, ha_lovelace_url_path)


def test_embedded_panel_context_follows_real_localizer_without_mutating_frame_root(ha_page, ha_url):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/profile/localization')
    ha_page.get_by_role('button', name='Language English').click()
    ha_page.get_by_role('textbox', name='Language').fill('Français')
    ha_page.get_by_role('option', name='Français French').click()
    changed = True
    try:
        ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.language === 'fr' && document.querySelector('home-assistant').hass.localize('panel.profile') === 'Profil'", timeout=15000)
        ha_page.evaluate("window.testFrenchLocalize = document.querySelector('home-assistant').hass.localize")
        ha_page.get_by_role('button', name='Langue Français').click()
        ha_page.get_by_role('textbox', name='Langue').fill('English')
        ha_page.get_by_role('option').first.click(timeout=10000)
        ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.language === 'en' && document.querySelector('home-assistant').hass.localize('panel.profile') === 'Profile'", timeout=15000)
        changed = False
        ha_page.evaluate("""() => {
          window.uixCoordinator.setStyleFramePanelsOverride(true);
          history.pushState(null, '', '/test-custom-panel');
          window.dispatchEvent(new Event('location-changed'));
        }""")
        handle = ha_page.locator('ha-panel-custom iframe').first.element_handle(timeout=15000)
        ha_page.wait_for_function("frame => !!frame.contentWindow?.uixFrameOptions?.hass && !!frame.contentDocument?.querySelector('test-custom-panel')", arg=handle, timeout=15000)
        frame = handle.content_frame()
        frame.add_script_tag(content=script)
        frame.evaluate("""() => {
          const root = document.querySelector('test-custom-panel');
          window.originalPanel = root.panel;
          window.originalRootHass = root.hass;
          root.panel = {...root.panel, url_path:'profile', title:'Profile'};
          window.dispatchEvent(new Event('uix-bootstrap'));
        }""")
        initial = frame.evaluate('UixPanelContextTest.getPanelState()')
        assert initial['panel']['panelTitle'] == 'Profile'
        frame.evaluate("""() => {
          window.uixFrameOptions.hass = {...window.uixFrameOptions.hass, localize: parent.testFrenchLocalize};
          window.dispatchEvent(new Event('uix-frame-context-update'));
        }""")
        frame.wait_for_function("() => UixPanelContextTest.getKnownPanelState().panel.panelTitle === 'Profil'", timeout=15000)
        assert frame.evaluate("document.querySelector('test-custom-panel').hass === window.originalRootHass") is True
    finally:
        if changed:
            ha_page.goto(f'{ha_url}/profile/localization')
            ha_page.get_by_role('button', name='Langue Français').click()
            ha_page.get_by_role('textbox', name='Langue').fill('English')
            ha_page.get_by_role('option', name='English anglais', exact=True).click()
            ha_page.wait_for_function("() => document.querySelector('home-assistant').hass.language === 'en'", timeout=15000)


def test_custom_panel_root_path_matches_its_internal_route_in_browser(ha_page, ha_url):
    warnings = []
    ha_page.on('console', lambda message: warnings.append(message.text))
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/test-custom-panel')
    panel = ha_page.locator('ha-panel-custom').first
    panel.wait_for(state='attached', timeout=15000)
    ha_page.add_script_tag(content=script)
    result = panel.evaluate("""async el => {
      const route = el.route;
      try {
        el.route = {...route, path:'dashboard'};
        const state = await UixPanelContextTest.getPanelState();
        return {state};
      } finally { el.route = route; }
    }""")
    assert result['state']['panel']['fullUrlPath'] == 'test-custom-panel/dashboard'
    assert result['state']['panel']['panelUrlPath'] == 'test-custom-panel'
    assert result['state']['panel']['viewUrlPath'] == 'dashboard'
    assert result['state']['panel']['globalTheme']
    assert not any('cannot resolve Panel information' in message for message in warnings)


def test_panel_context_waits_for_real_loading_screen_to_clear(ha_page, ha_url):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/profile/localization')
    panel = ha_page.locator('ha-panel-profile').first
    panel.wait_for(state='attached', timeout=15000)
    ha_page.add_script_tag(content=script)
    panel.evaluate("""el => {
      const parent = el.parentElement;
      const loading = document.createElement('hass-loading-screen');
      window.panelLoading = {el, parent, loading, settled:false};
      parent.replaceChild(loading, el);
      UixPanelContextTest.getPanelState().then(state => {window.panelLoading.state = state; window.panelLoading.settled = true;});
    }""")
    try:
        ha_page.wait_for_timeout(350)
        assert ha_page.evaluate('window.panelLoading.settled') is False
        ha_page.evaluate("window.panelLoading.parent.replaceChild(window.panelLoading.el, window.panelLoading.loading)")
        ha_page.wait_for_function('() => window.panelLoading.settled', timeout=10000)
        state = ha_page.evaluate('window.panelLoading.state')
        assert state['panel']['panelUrlPath'] == 'profile'
        assert state['panel']['fullUrlPath'] == 'profile/localization'
    finally:
        ha_page.evaluate("""() => { const t=window.panelLoading; if (t.loading.parentElement === t.parent) t.parent.replaceChild(t.el, t.loading); }""")


def test_route_less_custom_panel_frame_resolves_real_hass_theme(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/panel-context-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixPanelContextTest',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready", timeout=15000)
    ha_page.evaluate("""() => {
      window.uixCoordinator.setStyleFramePanelsOverride(true);
      history.pushState(null, '', '/test-custom-panel');
      window.dispatchEvent(new Event('location-changed'));
    }""")
    handle = ha_page.locator('ha-panel-custom iframe').first.element_handle(timeout=15000)
    ha_page.wait_for_function("frame => !!frame.contentWindow?.uixFrameOptions?.hass && !!frame.contentDocument?.querySelector('test-custom-panel')", arg=handle, timeout=15000)
    frame = handle.content_frame()
    frame.add_script_tag(content=script)
    result = frame.evaluate("""async () => {
      const root = document.querySelector('test-custom-panel');
      const route = root.route;
      try {
        root.route = undefined;
        return {state: await UixPanelContextTest.getPanelState(), expectedTheme: window.uixFrameOptions.hass.themes.theme};
      } finally { root.route = route; }
    }""")
    assert result['state']['panel']['fullUrlPath'] == ''
    assert result['state']['panel']['globalTheme'] == result['expectedTheme']

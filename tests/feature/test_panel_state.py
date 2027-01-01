from __future__ import annotations

import json
import subprocess
from pathlib import Path

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario, reset_theme, set_theme


REPO_ROOT = Path(__file__).resolve().parent.parent.parent
PANEL_TS_PATH = REPO_ROOT / "src" / "helpers" / "panel.ts"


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


def test_panel_context_uses_live_root_hass() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "panel_context_hass_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )


def test_panel_context_tracks_managed_frame_hass() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "panel_context_frame_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )


def test_custom_panel_internal_route_matches_its_browser_root_path() -> None:
    output = subprocess.check_output(
        [
            "node",
            "-e",
            (
                "const fs = require('fs');"
                "const esbuild = require('esbuild');"
                "const source = fs.readFileSync(process.argv[1], 'utf8');"
                "const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });"
                "const panel = {"
                "  panel: { component_name: 'custom', title: 'Generic' },"
                "  route: { prefix: '/generic', path: 'dashboard' },"
                "  narrow: true,"
                "  hass: { themes: { theme: 'UIX Test' } }"
                "};"
                "global.window = {"
                "  location: { pathname: '/generic', hash: '' },"
                "  addEventListener: () => {},"
                "};"
                "global.location = global.window.location;"
                "global.document = {};"
                "let unresolved = false;"
                "global.console = { groupCollapsed: () => { unresolved = true; }, log: () => {}, groupEnd: () => {} };"
                "const moduleObj = { exports: {} };"
                "const customRequire = (name) => {"
                "  if (name === './hass') return { hass: async () => panel.hass, isEmbeddedPanel: () => false, getCustomPanelName: () => '' };"
                "  if (name === './selecttree') return { selectTree: async () => panel };"
                "  throw new Error(`Unexpected module import: ${name}`);"
                "};"
                "new Function('require', 'module', 'exports', code)(customRequire, moduleObj, moduleObj.exports);"
                "moduleObj.exports.getPanelState().then((state) => process.stdout.write(JSON.stringify({ state, unresolved })));"
            ),
            str(PANEL_TS_PATH),
        ],
        cwd=REPO_ROOT,
        text=True,
    )

    result = json.loads(output)
    assert result["unresolved"] is False
    assert result["state"]["panel"]["fullUrlPath"] == "generic/dashboard"
    assert result["state"]["panel"]["panelUrlPath"] == "generic"
    assert result["state"]["panel"]["viewUrlPath"] == "dashboard"
    assert result["state"]["panel"]["globalTheme"] == "UIX Test"


def test_loading_screen_is_not_used_as_initial_panel_context() -> None:
    output = subprocess.check_output(
        [
            "node",
            "-e",
            r"""
const fs = require('fs');
const esbuild = require('esbuild');
const source = fs.readFileSync(process.argv[1], 'utf8');
const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });
const loading = { localName: 'hass-loading-screen', hass: { themes: { theme: 'Test' } } };
const panel = {
  localName: 'ha-panel-lovelace',
  panel: { component_name: 'lovelace', title: 'Dashboard' },
  route: { prefix: '/dashboard-thuis', path: '/home' },
  hass: { themes: { theme: 'Test' } },
  shadowRoot: { querySelector: () => ({ config: { views: [{ path: 'home', title: 'Home' }] } }) },
};
global.window = { location: { pathname: '/dashboard-thuis/home', hash: '' }, addEventListener: () => {} };
global.location = window.location;
global.document = {};
let elapsed = 0;
global.setTimeout = (callback, delay) => { elapsed += delay; queueMicrotask(callback); };
const moduleObj = { exports: {} };
const customRequire = (name) => {
  if (name === './hass') return { hass: async () => panel.hass, isEmbeddedPanel: () => false, getCustomPanelName: () => '' };
  if (name === './selecttree') return { selectTree: async () => elapsed < 2500 ? loading : panel };
  throw new Error(`Unexpected module import: ${name}`);
};
new Function('require', 'module', 'exports', code)(customRequire, moduleObj, moduleObj.exports);
moduleObj.exports.getPanelState().then((state) => process.stdout.write(JSON.stringify({ state, elapsed })));
""",
            str(PANEL_TS_PATH),
        ],
        cwd=REPO_ROOT,
        text=True,
        timeout=10,
    )

    result = json.loads(output)
    assert result["elapsed"] >= 2500
    assert result["state"]["panel"]["panelUrlPath"] == "dashboard-thuis"
    assert result["state"]["panel"]["fullUrlPath"] == "dashboard-thuis/home"
    assert result["state"]["panel"]["viewTitle"] == "Home"


def test_route_less_embedded_custom_panel_still_resolves() -> None:
    output = subprocess.check_output(
        [
            "node",
            "-e",
            r"""
const fs = require('fs');
const esbuild = require('esbuild');
const source = fs.readFileSync(process.argv[1], 'utf8');
const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });
const panel = { localName: 'my-custom-panel', hass: { themes: { theme: 'Test' } } };
global.window = { location: { pathname: '/custom', hash: '' }, addEventListener: () => {} };
global.location = window.location;
global.document = {};
const moduleObj = { exports: {} };
const customRequire = (name) => {
  if (name === './hass') return { hass: async () => panel.hass, isEmbeddedPanel: () => true, getCustomPanelName: () => 'my-custom-panel' };
  if (name === './selecttree') return { selectTree: async (_document, selector) => selector === 'my-custom-panel' ? panel : null };
  throw new Error(`Unexpected module import: ${name}`);
};
new Function('require', 'module', 'exports', code)(customRequire, moduleObj, moduleObj.exports);
moduleObj.exports.getPanelState().then((state) => process.stdout.write(JSON.stringify(state)));
""",
            str(PANEL_TS_PATH),
        ],
        cwd=REPO_ROOT,
        text=True,
        timeout=10,
    )

    state = json.loads(output)
    assert state["panel"]["fullUrlPath"] == ""
    assert state["panel"]["globalTheme"] == "Test"

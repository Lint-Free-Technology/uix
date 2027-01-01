from __future__ import annotations

import json
import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent
PANEL_TS_PATH = REPO_ROOT / "src" / "helpers" / "panel.ts"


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

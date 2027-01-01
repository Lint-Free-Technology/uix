"""Frame bootstrap and theme changes in a real browser iframe."""

import subprocess
import os
from pathlib import Path

from uix_extensions import _set_theme_file


ROOT = Path(__file__).resolve().parents[2]


def test_frame_without_a_matching_theme_target_is_untouched(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frame-apply-browser.ts",
        "--bundle", "--platform=browser", "--format=iife",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.evaluate("""() => {
      const frame = document.createElement('iframe'); frame.id = 'test-frame-no-target';
      frame.srcdoc = '<!doctype html><html><head></head><body>No target</body></html>'; document.body.append(frame);
    }""")
    handle = ha_page.locator("#test-frame-no-target").element_handle()
    ha_page.wait_for_function("frame => frame.contentDocument?.location.href === 'about:srcdoc'", arg=handle)
    frame = handle.content_frame()
    frame.evaluate("""() => {
      const hass = parent.document.querySelector('home-assistant').hass;
      window.uixFrameOptions = {roots: ['body'], themeTypes: ['missing-target'],
        hass: {...hass, themes: {...hass.themes, theme: 'uix-custom-panel-theme'}}};
      window.uixFrameBootstrapRequested = true;
    }""")
    frame.add_script_tag(content=script)
    frame.wait_for_function("() => !!document.body.hass", timeout=15000)
    frame.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    assert frame.evaluate("document.adoptedStyleSheets.length") == 0
    assert frame.locator("uix-node").count() == 0
    ha_page.locator("#test-frame-no-target").evaluate("el => el.remove()")


def test_non_lit_frame_bootstraps_and_clears_removed_theme_target(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frame-apply-browser.ts",
        "--bundle", "--platform=browser", "--format=iife",
    ], cwd=ROOT, text=True)
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.evaluate("""() => {
      const frame = document.createElement('iframe');
      frame.id = 'test-frame-apply';
      frame.srcdoc = '<!doctype html><html><head></head><body><wired-card>Test</wired-card></body></html>';
      document.body.append(frame);
    }""")
    handle = ha_page.locator("#test-frame-apply").element_handle()
    ha_page.wait_for_function("frame => !!frame.contentDocument?.querySelector('wired-card')", arg=handle)
    frame = handle.content_frame()
    frame.evaluate("""() => {
      const hass = parent.document.querySelector('home-assistant').hass;
      window.uixFrameOptions = {roots: ['body'], themeTypes: ['missing-target', 'test-custom-panel'],
        hass: {...hass, themes: {...hass.themes, theme: 'uix-custom-panel-theme'}}};
      window.uixFrameBootstrapRequested = true;
    }""")
    frame.add_script_tag(content=script)
    try:
        frame.wait_for_function("() => getComputedStyle(document.querySelector('wired-card')).backgroundColor === 'rgb(128, 128, 128)'", timeout=15000)
        assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
        frame.wait_for_function("() => getComputedStyle(document.querySelector('wired-card')).backgroundColor === 'rgb(255, 0, 0)'", timeout=15000)
        frame.evaluate("""() => {
          const options = window.uixFrameOptions;
          options.hass = {...options.hass, themes: {...options.hass.themes, theme: 'uix-global-blue'}};
          document.dispatchEvent(new CustomEvent('uix-update', {detail: {reason: 'theme'}}));
        }""")
        frame.wait_for_function("() => getComputedStyle(document.querySelector('wired-card')).backgroundColor !== 'rgb(255, 0, 0)'", timeout=15000)
    finally:
        ha_page.locator("#test-frame-apply").evaluate("el => el.remove()")
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})


def test_non_lit_frame_uses_fallback_when_preferred_theme_target_is_removed(ha, ha_page, ha_url, ha_lovelace_url_path):
    theme = "uix-frame-precedence-test"
    full = "body { background-color: rgb(190, 0, 0); }"
    fallback = "body { background-color: rgb(0, 0, 190); }"
    if hasattr(ha, "get_wrapped_container"):
        result = ha.get_wrapped_container().exec_run(["cat", "/config/themes.yaml"])
        assert result.exit_code == 0
        original_themes = result.output.decode()
    else:
        original_themes = (Path(os.environ["HA_CONFIG_DIR"]) / "themes.yaml").read_text()
    fixture = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frame-apply-browser.ts",
        "--bundle", "--platform=browser", "--format=iife",
    ], cwd=ROOT, text=True)
    try:
        _set_theme_file(None, {"theme": theme, "values": {"uix-frame-full": full, "uix-frame-fallback": fallback}}, ha)
        assert ha.api("POST", "services/frontend/reload_themes", json={}).ok
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
        ha_page.wait_for_function("name => !!document.querySelector('home-assistant')?.hass?.themes?.themes?.[name]", arg=theme, timeout=15000)
        ha_page.evaluate("""name => {
          const frame = document.createElement('iframe'); frame.id = 'test-frame-precedence';
          frame.srcdoc = '<!doctype html><html><head></head><body>Test</body></html>'; document.body.append(frame);
        }""", theme)
        handle = ha_page.locator("#test-frame-precedence").element_handle()
        ha_page.wait_for_function("frame => frame.contentDocument?.location.href === 'about:srcdoc'", arg=handle)
        frame = handle.content_frame()
        frame.evaluate("""name => {
          const hass = parent.document.querySelector('home-assistant').hass;
          window.uixFrameOptions = {roots: ['body'], themeTypes: ['frame-full', 'frame-fallback'],
            hass: {...hass, themes: {...hass.themes, theme: name}}};
          window.uixFrameBootstrapRequested = true;
        }""", theme)
        frame.add_script_tag(content=fixture)
        frame.wait_for_function("() => getComputedStyle(document.body).backgroundColor === 'rgb(190, 0, 0)'", timeout=15000)

        _set_theme_file(None, {"theme": theme, "values": {"uix-frame-fallback": fallback}}, ha)
        assert ha.api("POST", "services/frontend/reload_themes", json={}).ok
        ha_page.wait_for_function("name => { const t = document.querySelector('home-assistant')?.hass?.themes?.themes?.[name]; return t && !t['uix-frame-full'] && !!t['uix-frame-fallback']; }", arg=theme, timeout=15000)
        frame.evaluate("""name => {
          const hass = parent.document.querySelector('home-assistant').hass;
          window.uixFrameOptions.hass = {...hass, themes: {...hass.themes, theme: name}};
          document.dispatchEvent(new CustomEvent('uix-update', {detail: {reason: 'theme'}}));
        }""", theme)
        frame.wait_for_function("() => getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 190)'", timeout=15000)
        sheets = frame.evaluate("() => [...document.adoptedStyleSheets].map(sheet => [...sheet.cssRules].map(rule => rule.cssText).join(' '))")
        assert any("0, 0, 190" in sheet for sheet in sheets)
        assert not any("190, 0, 0" in sheet for sheet in sheets)
    finally:
        _set_theme_file(None, {"content": original_themes}, ha)
        ha.api("POST", "services/frontend/reload_themes", json={})

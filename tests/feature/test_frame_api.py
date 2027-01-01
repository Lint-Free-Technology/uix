"""Frame runtime installation using real browser iframes."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def frame_api(ha_page, ha_url, ha_lovelace_url_path):
    fixture = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frame-api-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixFrameApiTest",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.themes", timeout=15000)
    ha_page.add_script_tag(content=fixture)
    return ha_page


def test_frame_runtime_skips_blank_and_installs_after_real_navigation(frame_api):
    before = frame_api.evaluate("""() => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      window.testFrame = frame;
      window.testFrameOptions = {roots: ['body'], themeTypes: ['test']};
      UixFrameApiTest.setupFrameRuntime(frame, window.testFrameOptions);
      const count = frame.contentDocument.querySelectorAll('#uix-frame-loader').length;
      frame.srcdoc = '<!doctype html><html><head></head><body>Frame ready</body></html>';
      return count;
    }""")
    assert before == 0
    frame_api.wait_for_function("() => window.testFrame.contentDocument?.querySelectorAll('#uix-frame-loader').length === 1", timeout=15000)
    assert frame_api.evaluate("window.testFrame.contentDocument.querySelectorAll('#uix-frame-loader').length") == 1
    assert frame_api.evaluate("window.testFrame.contentDocument.location.href") == "about:srcdoc"
    frame_api.evaluate("window.testFrame.remove()")


def test_frame_runtime_notifies_loaded_frame_when_theme_changes(frame_api):
    frame_api.evaluate("""() => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      window.testFrame = frame;
      frame.srcdoc = '<!doctype html><html><head></head><body></body></html>';
    }""")
    frame_api.wait_for_function("() => window.testFrame.contentDocument?.location.href === 'about:srcdoc'", timeout=15000)
    frame_api.evaluate("""() => {
      const frame = window.testFrame;
      const hass = document.querySelector('home-assistant').hass;
      const options = {roots: ['body'], themeTypes: ['test'], hass};
      frame.contentWindow.uixFrameOptions = options;
      window.testFrameOptions = options;
      window.testFrameEvents = [];
      for (const event of ['uix-frame-hass-update', 'uix-frame-context-update']) {
        frame.contentWindow.addEventListener(event, () => window.testFrameEvents.push(event));
      }
      UixFrameApiTest.updateFrameRuntimeHass(frame, options, {...hass, themes: hass.themes});
      UixFrameApiTest.updateFrameRuntimeHass(frame, options, {...hass, themes: {...hass.themes, theme: 'Different test theme'}});
    }""")
    assert frame_api.evaluate("window.testFrameEvents") == ["uix-frame-hass-update", "uix-frame-context-update"]
    assert frame_api.evaluate("window.testFrameOptions.hass.themes.theme") == "Different test theme"
    frame_api.evaluate("window.testFrame.remove()")

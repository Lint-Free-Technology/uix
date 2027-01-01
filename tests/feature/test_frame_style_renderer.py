"""Non-Lit frame styling against Home Assistant themes and templates."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_frame_styles_follow_theme_and_release_template_subscription(ha, ha_page, ha_url, ha_lovelace_url_path):
    fixture = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frame-style-renderer-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixFrameStyleTest",
    ], cwd=ROOT, text=True)
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.add_script_tag(content=fixture)
    ha_page.evaluate("""() => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.frameStyleTest = {connection, original, subscribed: 0, unsubscribed: 0};
      connection.subscribeMessage = function(callback, message, ...args) {
        const promise = original.call(this, callback, message, ...args);
        if (message.type !== 'render_template' || !message.template.includes('wired-card')) return promise;
        window.frameStyleTest.subscribed++;
        return promise.then(unsubscribe => async () => { window.frameStyleTest.unsubscribed++; return unsubscribe(); });
      };
      const target = document.createElement('div');
      const card = document.createElement('wired-card');
      target.append(card); document.body.append(target);
      window.frameStyleTest.target = target;
      window.frameStyleTest.card = card;
      UixFrameStyleTest.applyFrameStyles(target, 'test-custom-panel', 'uix-custom-panel-theme');
    }""")
    try:
        ha_page.wait_for_function("() => getComputedStyle(window.frameStyleTest.card).backgroundColor === 'rgb(128, 128, 128)'", timeout=15000)
        assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
        ha_page.wait_for_function("() => getComputedStyle(window.frameStyleTest.card).backgroundColor === 'rgb(255, 0, 0)'", timeout=15000)
        assert ha_page.evaluate("window.frameStyleTest.subscribed") == 1

        ha_page.evaluate("UixFrameStyleTest.applyFrameStyles(window.frameStyleTest.target, 'test-custom-panel', 'uix-global-blue')")
        ha_page.wait_for_function("() => window.frameStyleTest.unsubscribed === 1 && getComputedStyle(window.frameStyleTest.card).backgroundColor !== 'rgb(255, 0, 0)'", timeout=15000)
        ha_page.evaluate("UixFrameStyleTest.applyFrameStyles(window.frameStyleTest.target, 'test-custom-panel', 'uix-custom-panel-theme')")
        ha_page.wait_for_function("() => window.frameStyleTest.subscribed === 2 && getComputedStyle(window.frameStyleTest.card).backgroundColor === 'rgb(255, 0, 0)'", timeout=15000)
        ha_page.evaluate("UixFrameStyleTest.clearFrameStyles(window.frameStyleTest.target)")
        ha_page.wait_for_function("() => window.frameStyleTest.unsubscribed === 2 && getComputedStyle(window.frameStyleTest.card).backgroundColor !== 'rgb(255, 0, 0)'", timeout=15000)
    finally:
        ha_page.evaluate("""() => {
          UixFrameStyleTest.clearFrameStyles(window.frameStyleTest.target);
          window.frameStyleTest.connection.subscribeMessage = window.frameStyleTest.original;
          window.frameStyleTest.target.remove();
        }""")
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})

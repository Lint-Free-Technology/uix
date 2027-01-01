"""Overlapping background requests in the live Home Assistant browser."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_view_background_discards_stale_async_setups(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/view-background-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixBackgroundTest",
    ], cwd=ROOT, text=True)
    entities = ["image.uix_race_first", "image.uix_race_second", "image.uix_race_third"]
    try:
        for index, entity in enumerate(entities):
            response = ha.api("POST", f"states/{entity}", json={"state": "ready", "attributes": {"entity_picture": f"/api/states/input_boolean.test_boolean?uix_race={index}"}})
            assert response.ok
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
        ha_page.wait_for_function("ids => { const states = document.querySelector('home-assistant')?.hass?.states; return !!states && ids.every(id => !!states[id]); }", arg=entities, timeout=15000)
        ha_page.add_script_tag(content=script)
        ha_page.evaluate("""() => {
          const hass = document.querySelector('home-assistant').hass;
          const original = hass.callWS;
          const drawer = document.createElement('div'); document.body.append(drawer);
          window.testBackground = {hass, original, drawer, pending: {}};
          hass.callWS = function(message, ...args) {
            const request = original.call(this, message, ...args);
            if (message.type !== 'auth/sign_path' || !message.path.includes('uix_race=')) return request;
            return request.then(result => new Promise(resolve => { window.testBackground.pending[message.path] = () => resolve(result); }));
          };
          drawer.style.setProperty('--uix-view-background-image-entity', 'image.uix_race_first');
          window.testBackground.first = UixBackgroundTest.manageViewBackground(drawer);
        }""")
        ha_page.wait_for_function("() => Object.keys(window.testBackground.pending).some(path => path.includes('uix_race=0'))", timeout=15000)
        ha_page.evaluate("""() => {
          const test = window.testBackground;
          test.drawer.style.setProperty('--uix-view-background-image-entity', 'image.uix_race_second');
          test.second = UixBackgroundTest.manageViewBackground(test.drawer);
        }""")
        ha_page.wait_for_function("() => Object.keys(window.testBackground.pending).some(path => path.includes('uix_race=1'))", timeout=15000)
        ha_page.evaluate("""async () => {
          const test = window.testBackground;
          test.pending[Object.keys(test.pending).find(path => path.includes('uix_race=1'))]();
          await test.second;
        }""")
        assert ha_page.locator("div[uix-view-background]").count() == 1
        ha_page.evaluate("""async () => {
          const test = window.testBackground;
          test.pending[Object.keys(test.pending).find(path => path.includes('uix_race=0'))]();
          await test.first;
        }""")
        assert ha_page.locator("div[uix-view-background]").count() == 1
        assert "uix_race=1" in ha_page.locator("div[uix-view-background] .uix-bg-image").evaluate("el => el.style.backgroundImage")
        ha_page.evaluate("""() => {
          const test = window.testBackground;
          test.drawer.style.setProperty('--uix-view-background-image-entity', 'image.uix_race_third');
          test.third = UixBackgroundTest.manageViewBackground(test.drawer);
        }""")
        ha_page.wait_for_function("() => Object.keys(window.testBackground.pending).some(path => path.includes('uix_race=2'))", timeout=15000)
        ha_page.evaluate("""async () => {
          const test = window.testBackground;
          test.drawer.remove(); UixBackgroundTest.cleanupViewBackground(test.drawer);
          test.pending[Object.keys(test.pending).find(path => path.includes('uix_race=2'))]();
          await test.third;
          await UixBackgroundTest.manageViewBackground(test.drawer);
        }""")
        assert ha_page.locator("div[uix-view-background]").count() == 0
        assert ha_page.evaluate("Object.keys(window.testBackground.pending).length") == 3
    finally:
        ha_page.evaluate("""() => {
          const test = window.testBackground;
          if (test) { test.hass.callWS = test.original; UixBackgroundTest.cleanupViewBackground(test.drawer); test.drawer.remove(); }
        }""")
        for entity in entities:
            ha.api("DELETE", f"states/{entity}")

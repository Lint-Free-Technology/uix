"""Custom sidebar navigation in real browser contexts."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.parametrize(("mode", "target", "new_tab"), [
    ("desktop", "/developer-tools/state", True),
    ("companion", "/developer-tools/state", False),
    ("mobile", "/developer-tools/state", False),
    ("ipad", "/developer-tools/state", False),
    ("desktop", "https://example.com/", False),
])
def test_sidebar_navigation_respects_browser_and_target(ha_page, ha_url, ha_lovelace_url_path, mode, target, new_tab):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "src/custom-sidebar-panel.ts",
        "--bundle", "--platform=browser", "--format=iife",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("""mode => {
      if (mode === 'companion') window.externalAppV2 = {};
      if (mode === 'mobile') Object.defineProperty(navigator, 'userAgent', {configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'});
      if (mode === 'ipad') {
        Object.defineProperty(navigator, 'platform', {configurable: true, value: 'MacIntel'});
        Object.defineProperty(navigator, 'maxTouchPoints', {configurable: true, value: 5});
      }
      window.testSidebarEvents = [];
      window.testHistoryBackCalls = 0;
      const originalBack = history.back.bind(history);
      history.back = () => { window.testHistoryBackCalls++; originalBack(); };
      document.addEventListener('location-changed', event => window.testSidebarEvents.push(event.detail?.replace), true);
      history.pushState({}, '', '/uix-test-prior');
      history.pushState({}, '', '/uix-test-current');
    }""", mode)
    if target.startswith("https:"):
        ha_page.route("https://example.com/**", lambda route: route.fulfill(status=200, content_type="text/html", body="external target"))

    def navigate():
        ha_page.evaluate("""target => {
          const panel = document.createElement('uix-custom-sidebar-panel');
          panel.panel = {config: {target, open_in_new_tab: true}};
          document.body.append(panel);
        }""", target)

    if new_tab:
        requests = []
        ha_page.context.on("request", lambda request: requests.append(request.url))
        with ha_page.expect_popup() as popup_info:
            navigate()
        popup = popup_info.value
        popup.wait_for_load_state("domcontentloaded", timeout=15000)
        assert f"{ha_url}{target}" in requests
        assert ha_page.evaluate("window.testHistoryBackCalls") == 1
        assert ha_page.evaluate("window.testSidebarEvents") == []
        popup.close()
    else:
        navigate()
        if target.startswith("https:"):
            ha_page.wait_for_url(target, timeout=15000)
            assert ha_page.url == target
        else:
            ha_page.wait_for_url(f"{ha_url}{target}", timeout=15000)
            assert ha_page.evaluate("window.testSidebarEvents") == [True]

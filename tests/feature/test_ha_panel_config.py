"""Custom-panel iframe state propagation in Home Assistant."""

from ha_testcontainer.visual.scenario_runner import reset_theme, set_theme


def test_custom_panel_updates_the_hass_reference_used_by_an_existing_frame(ha, ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready", timeout=15000)
    ha_page.evaluate("""() => {
      window.uixCoordinator.setStyleFramePanelsOverride(true);
      history.pushState(null, '', '/test-custom-panel');
      window.dispatchEvent(new Event('location-changed'));
    }""")
    panel = ha_page.locator("ha-panel-custom").first
    frame = panel.locator("iframe").first
    frame.wait_for(state="attached", timeout=15000)
    handle = frame.element_handle()
    ha_page.wait_for_function("frame => !!frame._uixFrameOptions?.hass?.connection", arg=handle, timeout=15000)
    try:
        set_theme(ha, "uix-custom-panel-theme")
        ha_page.wait_for_function("frame => frame._uixFrameOptions?.hass?.themes?.theme === 'uix-custom-panel-theme'", arg=handle, timeout=15000)
        assert panel.evaluate("el => { const frame = el.shadowRoot?.querySelector('iframe') || el.querySelector('iframe'); return frame._uixFrameOptions.hass === el.hass; }") is True
    finally:
        reset_theme(ha)

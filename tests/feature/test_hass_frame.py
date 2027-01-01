"""Home Assistant state in an embedded custom panel frame."""


def test_frame_receives_hass_without_its_own_home_assistant_root(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator && window.uixCoordinator.ready", timeout=15000)
    ha_page.evaluate("""() => {
      window.uixCoordinator.setStyleFramePanelsOverride(true);
      history.pushState(null, '', '/test-custom-panel');
      window.dispatchEvent(new Event('location-changed'));
    }""")
    frame = ha_page.locator("ha-panel-custom iframe").first
    frame.wait_for(state="attached", timeout=15000)
    handle = frame.element_handle()
    ha_page.wait_for_function("frame => !!frame.contentWindow?.uixFrameOptions?.hass?.connection", arg=handle, timeout=20000)
    result = frame.evaluate("""frame => ({
      hasRoot: !!frame.contentDocument.querySelector('home-assistant'),
      hasConnection: !!frame.contentWindow.uixFrameOptions.hass.connection,
      user: frame.contentWindow.uixFrameOptions.hass.user?.id,
      parentUser: document.querySelector('home-assistant').hass.user?.id,
    })""")
    assert result["hasRoot"] is False
    assert result["hasConnection"] is True
    assert result["user"] and result["user"] == result["parentUser"]

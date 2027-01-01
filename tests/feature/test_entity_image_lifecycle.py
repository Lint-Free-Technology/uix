"""Entity image lifecycle against Home Assistant's real tile component."""

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


def test_tile_image_updates_across_detach_and_reconnect(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "image_lifecycle", "view_path": "image-lifecycle",
                "card": {"type": "tile", "entity": "light.bed_light"}}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        icon = ha_page.locator("hui-tile-card ha-tile-icon").first
        icon.wait_for(state="attached", timeout=15000)
        handle = icon.element_handle()
        ha_page.wait_for_function("el => window.uixCoordinator?._mediaSourceImageCallbacks.has(el)", arg=handle)
        icon.evaluate("""el => {
          window.testTileParent = el.parentNode;
          window.testTile = el;
          el.style.setProperty('--uix-image', '/local/media/daniel_craig_cropped.jpg');
          window.dispatchEvent(new Event('uix-media-source-update'));
        }""")
        ha_page.wait_for_function("el => el.imageUrl?.includes('daniel_craig_cropped.jpg')", arg=handle)
        icon.evaluate("el => el.remove()")
        assert ha_page.evaluate("() => !window.uixCoordinator._mediaSourceImageCallbacks.has(window.testTile)")
        ha_page.evaluate("""() => {
          window.testTile.style.setProperty('--uix-image', '/local/media/kitchen.jpg');
          window.testTileParent.appendChild(window.testTile);
        }""")
        ha_page.wait_for_function("el => window.uixCoordinator._mediaSourceImageCallbacks.has(el) && el.imageUrl?.includes('kitchen.jpg')", arg=handle)
        ha_page.evaluate("""() => {
          window.testTile.style.removeProperty('--uix-image');
          window.dispatchEvent(new Event('uix-media-source-update'));
        }""")
        ha_page.wait_for_function("el => !el.imageUrl", arg=handle)
        assert ha_page.evaluate("() => window.uixCoordinator._mediaSourceImageCallbacks.has(window.testTile)")
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_coordinator_prunes_disconnected_media_image_consumers(ha_page, ha_url, ha_lovelace_url_path):
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => window.uixCoordinator && window.uixCoordinator.ready", timeout=15000)
    ha_page.evaluate("""() => {
      window.testImageConsumer = document.createElement('div');
      document.body.appendChild(window.testImageConsumer);
      window.testImageUpdates = 0;
      window.uixCoordinator._registerMediaSourceImageCallback(window.testImageConsumer, () => window.testImageUpdates++);
      window.dispatchEvent(new Event('uix-media-source-update'));
    }""")
    assert ha_page.evaluate("window.testImageUpdates") == 1
    ha_page.evaluate("""() => {
      window.testImageConsumer.remove();
      window.uixCoordinator._imageForEntityCleanup();
      window.dispatchEvent(new Event('uix-media-source-update'));
    }""")
    assert ha_page.evaluate("window.testImageUpdates") == 1
    assert ha_page.evaluate("() => window.uixCoordinator._mediaSourceImageCallbacks.has(window.testImageConsumer)") is False
    ha_page.evaluate("""() => {
      document.body.appendChild(window.testImageConsumer);
      window.uixCoordinator._registerMediaSourceImageCallback(window.testImageConsumer, () => window.testImageUpdates++);
      window.dispatchEvent(new Event('uix-media-source-update'));
    }""")
    assert ha_page.evaluate("window.testImageUpdates") == 2
    ha_page.evaluate("window.testImageConsumer.remove()")

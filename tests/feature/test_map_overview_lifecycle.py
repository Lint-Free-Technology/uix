"""Map overview image refresh and subscription lifecycle in Home Assistant."""

import pytest


@pytest.fixture
def map_overview(ha_page, ha_url):
    ha_page.goto(f"{ha_url}/map")
    overview = ha_page.locator("hui-map-overview").first
    overview.wait_for(state="attached", timeout=20000)
    handle = overview.element_handle()
    overview.evaluate("""el => {
      window.testMapParent = el.parentNode;
      window.testMap = el;
      el.style.setProperty('--uix-image-for-person_james_bond_007', '/local/media/daniel_craig_cropped.jpg');
      el.requestUpdate();
    }""")
    ha_page.wait_for_function("el => el._uixMapOverviewImageVars?.has('--uix-image-for-person_james_bond_007')", arg=handle, timeout=15000)
    ha_page.locator("hui-map-overview div.avatar img[src*='daniel_craig_cropped.jpg']").first.wait_for(state="attached", timeout=15000)
    overview.evaluate("el => el.updateComplete")
    ha_page.wait_for_function("el => !el.isUpdatePending", arg=handle)
    return overview, handle


def test_map_overview_refreshes_and_resubscribes_after_reconnection(ha_page, map_overview):
    overview, handle = map_overview
    overview.evaluate("el => el.remove()")
    assert ha_page.evaluate("() => !window.uixCoordinator._mediaSourceImageCallbacks.has(window.testMap)")
    ha_page.evaluate("""() => {
      window.testMap.style.setProperty('--uix-image-for-person_james_bond_007', '/local/media/question_mark_cropped.jpg');
      window.testMapParent.appendChild(window.testMap);
    }""")
    ha_page.wait_for_function("el => el._uixMapOverviewImageVars?.has('--uix-image-for-person_james_bond_007') && window.uixCoordinator._mediaSourceImageCallbacks.has(el)", arg=handle, timeout=15000)
    ha_page.locator("hui-map-overview div.avatar img[src*='question_mark_cropped.jpg']").first.wait_for(state="attached", timeout=15000)


def test_detached_map_does_not_reregister_image_callbacks(ha_page, map_overview):
    overview, handle = map_overview
    overview.evaluate("async el => { el.requestUpdate(); el.remove(); await el.updateComplete; }")
    assert ha_page.evaluate("() => !window.testMap._uixMapOverviewImageVars && !window.uixCoordinator._imageForEntityCallbacks.get('--uix-image-for-person_james_bond_007', window.testMap)")
    assert ha_page.evaluate("() => !window.uixCoordinator._mediaSourceImageCallbacks.has(window.testMap) && !window.testMap._uixMapOverviewStyleController")

    ha_page.evaluate("""() => {
      window.testMap.style.setProperty('--uix-image-for-person_james_bond_007', '/local/media/question_mark_cropped.jpg');
      window.testMapParent.appendChild(window.testMap);
    }""")
    ha_page.wait_for_function("el => el._uixMapOverviewImageVars?.has('--uix-image-for-person_james_bond_007') && window.uixCoordinator._imageForEntityCallbacks.get('--uix-image-for-person_james_bond_007', el)?.size && window.uixCoordinator._mediaSourceImageCallbacks.has(el)", arg=handle, timeout=15000)
    ha_page.locator("hui-map-overview div.avatar img[src*='question_mark_cropped.jpg']").first.wait_for(state="attached", timeout=15000)

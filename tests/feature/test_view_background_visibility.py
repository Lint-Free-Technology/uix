"""Verify the UIX background is visible through Home Assistant's panel."""

from __future__ import annotations

from io import BytesIO

from PIL import Image
from ha_testcontainer.visual.scenario_runner import (
    clear_scenario,
    goto_scenario,
    push_scenario,
    reset_theme,
    set_theme,
)


def test_view_background_is_visible_and_restores_panel_styles(
    ha, ha_scenario_page, ha_url, ha_lovelace_url_path
) -> None:
    scenario = {
        "id": "view-background-visible",
        "view_path": "view-background-visible",
        "card": {"type": "markdown", "content": "Background visibility"},
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            page.evaluate("""() => {
              const drawer = document.querySelector('home-assistant').shadowRoot
                .querySelector('home-assistant-main').shadowRoot
                .querySelector('ha-drawer');
              drawer.style.setProperty('--app-header-background-color', 'rgb(30, 40, 50)');
              drawer.style.setProperty('--sidebar-background-color', 'rgb(40, 50, 60)', 'important');
              const panel = drawer.querySelector('partial-panel-resolver');
              panel.style.setProperty('--ha-panel-background', 'rgb(15, 20, 25)');
              panel.style.setProperty('--lovelace-background', 'rgb(15, 20, 25)', 'important');
            }""")
            set_theme(ha, "uix-test-view-bg-visibility")
            page.wait_for_function("""() => {
              const panel = document.querySelector('home-assistant')?.shadowRoot
                ?.querySelector('home-assistant-main')?.shadowRoot
                ?.querySelector('ha-drawer partial-panel-resolver');
              return panel?.style.getPropertyValue('--ha-panel-background') === 'transparent';
            }""", timeout=15000)
            page.wait_for_function("""() => {
              const drawer = document.querySelector('home-assistant')?.shadowRoot
                ?.querySelector('home-assistant-main')?.shadowRoot?.querySelector('ha-drawer');
              return drawer?.style.getPropertyValue('--app-header-background-color') === 'rgb(30, 40, 50)' &&
                drawer.style.getPropertyValue('--sidebar-background-color') === 'rgb(40, 50, 60)' &&
                drawer.style.getPropertyPriority('--sidebar-background-color') === 'important';
            }""", timeout=15000)
            page.wait_for_timeout(1000)
            image = Image.open(BytesIO(page.screenshot())).convert("RGB")
            pixel = image.getpixel((image.width - 40, image.height - 40))
            assert all(abs(actual - expected) <= 3 for actual, expected in zip(pixel, (17, 201, 61))), pixel
            reset_theme(ha)
            page.wait_for_function("""() => {
              const panel = document.querySelector('home-assistant')?.shadowRoot
                ?.querySelector('home-assistant-main')?.shadowRoot
                ?.querySelector('ha-drawer partial-panel-resolver');
              return panel?.style.getPropertyValue('--ha-panel-background') === 'rgb(15, 20, 25)' &&
                panel.style.getPropertyValue('--lovelace-background') === 'rgb(15, 20, 25)' &&
                panel.style.getPropertyPriority('--lovelace-background') === 'important';
            }""", timeout=15000)
            page.wait_for_function("""() => {
              const drawer = document.querySelector('home-assistant')?.shadowRoot
                ?.querySelector('home-assistant-main')?.shadowRoot?.querySelector('ha-drawer');
              return drawer?.style.getPropertyValue('--app-header-background-color') === 'rgb(30, 40, 50)' &&
                drawer.style.getPropertyValue('--sidebar-background-color') === 'rgb(40, 50, 60)' &&
                drawer.style.getPropertyPriority('--sidebar-background-color') === 'important';
            }""", timeout=15000)
            assert page.locator("div[uix-view-background]").count() == 0
    finally:
        reset_theme(ha)
        clear_scenario(ha, ha_lovelace_url_path)

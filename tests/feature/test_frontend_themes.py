"""Applying local themes with Home Assistant's real theme helper."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_frontend_theme_application_uses_current_themes_and_restores_target_state(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/frontend-themes-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixFrontendThemeTest",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!customElements.get('hui-view-container') && !!document.querySelector('home-assistant')?.hass?.themes", timeout=15000)
    ha_page.add_script_tag(content=script)
    result = ha_page.evaluate("""async () => {
      const target = document.createElement('div');
      document.body.append(target);
      const first = await UixFrontendThemeTest.applyFrontendThemeOnElement(target, 'uix-global-blue');
      const firstColor = target.style.getPropertyValue('--primary-color');
      const firstOwnsThemes = Object.prototype.hasOwnProperty.call(target, '_themes');
      const original = {existing: true};
      Object.defineProperty(target, '_themes', {value: original, writable: true, configurable: false});
      const second = await UixFrontendThemeTest.applyFrontendThemeOnElement(target, 'uix-global-blue');
      const restored = target._themes === original;
      target.style.setProperty = () => { throw new Error('injected style failure'); };
      const failed = await UixFrontendThemeTest.applyFrontendThemeOnElement(target, 'uix-global-blue');
      const restoredAfterFailure = target._themes === original;
      target.remove();
      return {first, firstColor, firstOwnsThemes, second, restored, failed, restoredAfterFailure};
    }""")
    assert result["first"] is True
    assert result["firstColor"]
    assert result["firstOwnsThemes"] is False
    assert result["second"] is True
    assert result["restored"] is True
    assert result["failed"] is False
    assert result["restoredAfterFailure"] is True

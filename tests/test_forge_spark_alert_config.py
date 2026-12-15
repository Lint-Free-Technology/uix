from __future__ import annotations

import subprocess
from functools import lru_cache
from pathlib import Path

from playwright.sync_api import Page


REPO_ROOT = Path(__file__).resolve().parent.parent


@lru_cache(maxsize=1)
def _alert_source() -> str:
    return subprocess.check_output(
        [
            "node",
            "-e",
            (
                "const esbuild = require('esbuild');"
                "const result = esbuild.buildSync({"
                "  entryPoints: ['src/forge/sparks/uix-spark-alert.ts'],"
                "  bundle: true, write: false, format: 'iife',"
                "  globalName: 'AlertSparkTest', target: 'es2017'"
                "});"
                "process.stdout.write(result.outputFiles[0].text);"
            ),
        ],
        cwd=REPO_ROOT,
        text=True,
    )


def test_alert_config_update_renders_without_hass_update(page: Page) -> None:
    result = page.evaluate(
        """async (source) => {
          const { UixForgeSparkAlert } = new Function(`${source}\nreturn AlertSparkTest;`)();
          const config = {
            active: false, clear_name: 'Clear', alert_name: 'Alert',
            clear_color: 'green', alert_color: 'red',
          };
          const alert = document.createElement('uix-forge-alert');
          alert.config = config;
          document.body.appendChild(alert);
          await alert.updateComplete;
          const read = () => ({
            name: alert.shadowRoot.querySelector('[slot="primary"]').textContent.trim(),
            color: alert.shadowRoot.querySelector('ha-card').style.getPropertyValue('--ha-alert-color'),
          });
          const before = read();
          const spark = new UixForgeSparkAlert({ forge: {} }, config);
          spark._element = alert;
          // Forge can update a template result in the existing config object.
          config.active = true;
          spark.configUpdated(config);
          await alert.updateComplete;
          const after = read();
          alert.remove();
          return { before, after };
        }""",
        _alert_source(),
    )

    assert result == {
        "before": {"name": "Clear", "color": "var(--green-color)"},
        "after": {"name": "Alert", "color": "var(--red-color)"},
    }


def test_alert_card_focus_treatment(page: Page) -> None:
    result = page.evaluate(
        """async (source) => {
          new Function(`${source}\nreturn AlertSparkTest;`)();
          const alert = document.createElement('uix-forge-alert');
          alert.config = { active: true, alert_color: 'red', tap_action: { action: 'more-info' } };
          alert.style.setProperty('--red-color', 'rgb(255, 0, 0)');
          document.body.appendChild(alert);
          await alert.updateComplete;
          const card = alert.shadowRoot.querySelector('ha-card');
          const tile = alert.shadowRoot.querySelector('ha-tile-container');
          card.style.border = '1px solid transparent';
          const before = getComputedStyle(card).boxShadow;
          tile.setAttribute('focused', '');
          const focused = {
            shadow: getComputedStyle(card).boxShadow,
            border: getComputedStyle(card).borderColor,
          };
          tile.removeAttribute('focused');
          const after = getComputedStyle(card).boxShadow;
          alert.remove();
          return { before, focused, after };
        }""",
        _alert_source(),
    )

    assert result["before"] == "none"
    assert "rgb(255, 0, 0) 0px 0px 0px 1px" in result["focused"]["shadow"]
    assert result["focused"]["border"] == "rgb(255, 0, 0)"
    assert result["after"] == "none"

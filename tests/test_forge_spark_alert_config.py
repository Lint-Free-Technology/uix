from __future__ import annotations

import subprocess
from pathlib import Path

from playwright.sync_api import Page


REPO_ROOT = Path(__file__).resolve().parent.parent


def test_alert_config_update_renders_without_hass_update(page: Page) -> None:
    source = subprocess.check_output(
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
        source,
    )

    assert result == {
        "before": {"name": "Clear", "color": "var(--green-color)"},
        "after": {"name": "Alert", "color": "var(--red-color)"},
    }

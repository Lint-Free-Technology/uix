"""Explicit exception for add-on app panels unavailable in container HA."""

import subprocess
from pathlib import Path


def test_app_frame_receives_live_root_hass_without_panel_hass():
    root = Path(__file__).resolve().parents[3]
    subprocess.run(["node", str(Path(__file__).with_name("app_frame_hass_regression.cjs"))], cwd=root, check=True)

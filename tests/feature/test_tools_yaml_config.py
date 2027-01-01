from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_reload_buttons_use_root_hass_and_keep_locks_admin_only() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "tools_yaml_config_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

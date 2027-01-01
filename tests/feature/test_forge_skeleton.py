from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_forge_skeleton_lifecycle_visibility_and_grid_options() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "forge_skeleton_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

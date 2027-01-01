from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_badge_molds_follow_preview_through_skeleton_overlay() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "forge_badge_preview_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

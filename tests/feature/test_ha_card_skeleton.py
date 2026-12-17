from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_skeleton_overlay_does_not_duplicate_card_styling() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "ha_card_skeleton_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_card_and_badge_visual_editors_preserve_uix() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "editor_uix_compat_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

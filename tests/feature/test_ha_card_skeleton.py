from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_nested_styling_retries_after_wrapper_rebuild() -> None:
    subprocess.run(
        ["node", str(REPO_ROOT / "tests" / "feature" / "fixtures" / "legacy_node_regressions" / "uix_skeleton_timing_regression.cjs")],
        cwd=REPO_ROOT,
        check=True,
    )

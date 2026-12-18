"""Ensure new Python test modules are placed in a test-suite folder."""

from pathlib import Path


TESTS_DIR = Path(__file__).resolve().parents[1]
# Visual scenarios and documentation have their own runners and tasks.
SEPARATE_RUNNERS = {
    "test_doc_audit.py",
    "visual/test_doc_images.py",
    "visual/test_scenarios.py",
}


def test_python_test_modules_are_in_a_suite_folder() -> None:
    misplaced = []
    for path in TESTS_DIR.rglob("test_*.py"):
        relative = path.relative_to(TESTS_DIR)
        if relative.parts[0] not in {"smoke", "feature"} and relative.as_posix() not in SEPARATE_RUNNERS:
            misplaced.append(relative.as_posix())
    assert not misplaced, f"Move these Python test modules to tests/smoke or tests/feature: {sorted(misplaced)}"

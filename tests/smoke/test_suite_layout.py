"""Ensure new Python test modules are placed in a test-suite folder."""

from pathlib import Path


TESTS_DIR = Path(__file__).resolve().parents[1]
# Visual scenarios and documentation have their own runners and tasks.
SEPARATE_RUNNERS = {
    "test_doc_audit.py",
    "visual/test_doc_images.py",
    "visual/test_scenarios.py",
}
LEGACY_NODE_HELPERS = {
    "app_frame_hass_regression.cjs",
    "editor_uix_compat_regression.cjs",
    "forge_badge_preview_regression.cjs",
    "forge_skeleton_regression.cjs",
    "ha_card_skeleton_regression.cjs",
    "panel_context_frame_regression.cjs",
    "panel_context_hass_regression.cjs",
    "tools_yaml_config_regression.cjs",
    "uix_skeleton_timing_regression.cjs",
}


def test_python_test_modules_are_in_a_suite_folder() -> None:
    misplaced = []
    for path in TESTS_DIR.rglob("test_*.py"):
        relative = path.relative_to(TESTS_DIR)
        if relative.parts[0] not in {"smoke", "feature"} and relative.as_posix() not in SEPARATE_RUNNERS:
            misplaced.append(relative.as_posix())
    assert not misplaced, f"Move these Python test modules to tests/smoke or tests/feature: {sorted(misplaced)}"


def test_no_standalone_node_regression_scripts() -> None:
    legacy_helpers = TESTS_DIR / "feature" / "fixtures" / "legacy_node_regressions"
    misplaced = [
        path.relative_to(TESTS_DIR).as_posix()
        for path in TESTS_DIR.rglob("*.cjs")
        if path.parent != legacy_helpers or path.name not in LEGACY_NODE_HELPERS
    ]
    assert not misplaced, f"Use Python and ha-testcontainer for new tests: {sorted(misplaced)}"

    suite_sources = "\n".join(path.read_text() for path in (TESTS_DIR / "feature").glob("test_*.py"))
    unreferenced = [path.name for path in legacy_helpers.glob("*.cjs") if path.name not in suite_sources]
    assert not unreferenced, f"Legacy helpers must be invoked by feature tests: {sorted(unreferenced)}"

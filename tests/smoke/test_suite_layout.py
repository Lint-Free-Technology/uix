"""Ensure new Python test modules are placed in a test-suite folder."""

import ast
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


def test_no_standalone_node_regression_scripts() -> None:
    app_iframe_exception = TESTS_DIR / "feature" / "app_iframe_exception" / "app_frame_hass_regression.cjs"
    misplaced = [
        path.relative_to(TESTS_DIR).as_posix()
        for path in TESTS_DIR.rglob("*.cjs")
        if path != app_iframe_exception
    ]
    assert not misplaced, f"Use Python and ha-testcontainer for new tests: {sorted(misplaced)}"


def test_node_invocations_only_compile_browser_fixtures() -> None:
    """Catch inline Node regression harnesses while allowing fixture compilation."""
    violations = []
    for path in TESTS_DIR.rglob("test_*.py"):
        relative = path.relative_to(TESTS_DIR)
        if relative.parts[:2] == ("feature", "app_iframe_exception"):
            continue
        for node in ast.walk(ast.parse(path.read_text())):
            if not isinstance(node, ast.Call) or not node.args or not isinstance(node.args[0], (ast.List, ast.Tuple)):
                continue
            args = node.args[0].elts
            if not args or not isinstance(args[0], ast.Constant) or args[0].value != "node":
                continue
            script = args[2].value if len(args) >= 3 and isinstance(args[2], ast.Constant) and isinstance(args[2].value, str) else ""
            forbidden = ("new Function", "eval(", "node:assert", "node:test", "require('assert')", 'require("assert")')
            if len(args) < 3 or not isinstance(args[1], ast.Constant) or args[1].value != "-e" or "esbuild." not in script or any(value in script for value in forbidden):
                violations.append(f"{relative}:{node.lineno}")
    assert not violations, f"Use Python and ha-testcontainer for regression assertions: {sorted(violations)}"

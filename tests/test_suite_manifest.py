"""Keep Python test modules assigned to the intended execution stage."""

from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent
# Visual scenarios and documentation have their own runners and tasks.
SEPARATE_RUNNERS = {
    "tests/test_doc_audit.py",
    "tests/visual/test_doc_images.py",
    "tests/visual/test_scenarios.py",
}


def test_python_test_modules_are_assigned_to_one_suite() -> None:
    suites = {}
    for name in ("smoke", "feature"):
        manifest = REPO_ROOT / "tests" / f"{name}.txt"
        entries = [line.strip() for line in manifest.read_text().splitlines() if line.strip()]
        duplicates = sorted({entry for entry in entries if entries.count(entry) > 1})
        assert not duplicates, f"Duplicate entries in {manifest.name}: {duplicates}"
        suites[name] = set(entries)

    overlap = suites["smoke"] & suites["feature"]
    assert not overlap, f"Tests listed in both suites: {sorted(overlap)}"

    listed = suites["smoke"] | suites["feature"]
    modules = {
        path.relative_to(REPO_ROOT).as_posix()
        for path in (REPO_ROOT / "tests").rglob("test_*.py")
    }
    missing = modules - SEPARATE_RUNNERS - listed
    unexpected = listed - (modules - SEPARATE_RUNNERS)
    assert not missing, f"Add these Python test modules to smoke.txt or feature.txt: {sorted(missing)}"
    assert not unexpected, f"Invalid or separately run entries in test manifests: {sorted(unexpected)}"

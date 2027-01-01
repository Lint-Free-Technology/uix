"""Build outputs and reactive fixtures, asserted in Python and a real browser."""

import base64
import json
import os
import subprocess
import time
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
ROLLDOWN = ROOT / "node_modules/.bin/rolldown"
ESBUILD = ROOT / "node_modules/.bin/esbuild"


def _build_config(tmp_path, content):
    path = tmp_path / "rolldown.config.mjs"
    path.write_text(content)
    return path


def test_bundles_keep_fixed_names_and_es2017_syntax(tmp_path, ha_page, ha_url, ha_lovelace_url_path):
    names = ["uix.js", "uixFrame.js", "uixToolsPanel.js", "uixCustomSidebarPanel.js", "my-awesome-card.js"]
    metadata = tmp_path / "release-metadata.json"
    config = _build_config(tmp_path, f"""
      import {{writeFileSync}} from 'node:fs';
      import builds from {json.dumps((ROOT / 'rolldown.config.mjs').as_uri())};
      import testCard from {json.dumps((ROOT / 'tests/test-custom-card/rolldown.config.mjs').as_uri())};
      const actual = [...builds, testCard];
      writeFileSync({json.dumps(str(metadata))}, JSON.stringify(actual.map(build => ({{file: build.output.file, minify: build.output.minify}}))));
      export default actual.map((build, index) => ({{...build, output: {{...build.output, file: {json.dumps(str(tmp_path))} + '/' + {json.dumps(names)}[index]}}}}));
    """)
    subprocess.run([str(ROLLDOWN), "-c", str(config)], cwd=ROOT, check=True, timeout=60)
    info = json.loads(metadata.read_text())
    assert [entry["file"] for entry in info] == ["custom_components/uix/uix.js", "custom_components/uix/uixFrame.js", "custom_components/uix/uixToolsPanel.js", "custom_components/uix/uixCustomSidebarPanel.js", "tests/test-custom-card/dist/my-awesome-card.js"]
    assert all(entry["minify"] is True for entry in info)
    acorn = subprocess.check_output([str(ESBUILD), "tests/fixtures/acorn-browser.ts", "--bundle", "--platform=browser", "--format=iife", "--global-name=UixAcornTest"], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.add_script_tag(content=acorn)
    for name in names:
        code = (tmp_path / name).read_text()
        result = ha_page.evaluate("""code => {
          const ast = UixAcornTest.parse(code, {ecmaVersion: 2017, sourceType: 'module'});
          let imports = 0;
          const visit = node => {
            if (!node || typeof node !== 'object') return;
            if (node.type === 'ImportDeclaration' || node.type === 'ImportExpression' ||
                ((node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') && node.source)) imports++;
            for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value);
          };
          visit(ast);
          return {imports};
        }""", code)
        assert result["imports"] == 0, name


def test_legacy_lit_decorators_and_typescript_imports(tmp_path, ha_page, ha_url, ha_lovelace_url_path):
    output = tmp_path / "reactive-probe.js"
    config = _build_config(tmp_path, f"""
      import {{createBuild}} from {json.dumps((ROOT / 'build/rolldown-config.mjs').as_uri())};
      export default createBuild('tests/fixtures/rolldown/reactive-element.ts', {json.dumps(str(output))});
    """)
    subprocess.run([str(ROLLDOWN), "-c", str(config)], cwd=ROOT, check=True, timeout=60)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    encoded = base64.b64encode(output.read_bytes()).decode()
    result = ha_page.evaluate("async encoded => (await import('data:text/javascript;base64,' + encoded)).checkReactivity()", encoded)
    assert result == {"initial": {"badge": False, "tab": "native", "ownsBadge": False, "ownsHass": False}, "changes": ["_config", "_tab", "badge", "hass"]}


def test_watch_rebuilds_changed_source(tmp_path):
    source = tmp_path / "input.ts"
    output = tmp_path / "output.js"
    metadata = tmp_path / "watch-metadata.json"
    source.write_text('export const value: string = "before";')
    config = _build_config(tmp_path, f"""
      import {{writeFileSync}} from 'node:fs';
      import {{createBuild}} from {json.dumps((ROOT / 'build/rolldown-config.mjs').as_uri())};
      const config = createBuild({json.dumps(str(source))}, {json.dumps(str(output))});
      writeFileSync({json.dumps(str(metadata))}, JSON.stringify({{minify: config.output.minify}}));
      export default config;
    """)
    env = {**os.environ, "ROLLDOWN_WATCH": "true"}
    process = subprocess.Popen([str(ROLLDOWN), "-c", str(config), "--watch"], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        def wait_for(value):
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                assert process.poll() is None, "Rolldown watch exited before rebuilding"
                if output.exists() and value in output.read_text():
                    return
                time.sleep(0.1)
            raise AssertionError(f"Rolldown watch did not produce {value!r}")

        wait_for("before")
        assert json.loads(metadata.read_text())["minify"] is False
        assert "\n" in output.read_text()
        source.write_text('export const value: string = "after";')
        wait_for("after")
    finally:
        process.terminate()
        process.wait(timeout=10)

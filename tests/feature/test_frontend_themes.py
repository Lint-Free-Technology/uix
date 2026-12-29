"""Regression coverage for applying a local Home Assistant theme."""

import subprocess
from pathlib import Path


def test_frontend_theme_application_uses_current_themes_and_restores_target_state():
    repo_root = Path(__file__).resolve().parents[2]
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
const source = fs.readFileSync('src/helpers/frontend_themes.ts', 'utf8');
const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });
const current = { themes: { theme: 'global', themes: { local: {} } } };
let calls = [];
let fail = false;
global.customElements = { get: () => true };
global.document = { createElement: () => ({
  _applyTheme() {
    if (!this._themes) return;
    calls.push({ themes: this._themes, theme: this.theme });
    if (fail) throw new Error('apply failed');
  },
}) };
const moduleObj = { exports: {} };
new Function('require', 'module', 'exports', code)(
  (name) => { if (name === './hass') return { hass: async () => current }; throw new Error(name); },
  moduleObj, moduleObj.exports,
);
async function main() {
  const target = {};
  assert.strictEqual(await moduleObj.exports.applyFrontendThemeOnElement(target, 'local'), true);
  assert.deepStrictEqual(calls.pop(), { themes: current.themes, theme: 'local' });
  assert.strictEqual(Object.hasOwnProperty.call(target, '_themes'), false);

  const original = { existing: true };
  Object.defineProperty(target, '_themes', { value: original, writable: true, configurable: false });
  assert.strictEqual(await moduleObj.exports.applyFrontendThemeOnElement(target, undefined), true);
  assert.deepStrictEqual(calls.pop(), { themes: current.themes, theme: undefined });
  assert.strictEqual(target._themes, original);

  fail = true;
  const originalError = console.error;
  console.error = () => {};
  try {
    assert.strictEqual(await moduleObj.exports.applyFrontendThemeOnElement(target, 'local'), false);
    assert.strictEqual(target._themes, original);
  } finally {
    console.error = originalError;
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=repo_root,
        check=True,
    )

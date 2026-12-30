from __future__ import annotations

import subprocess
from pathlib import Path


def test_view_background_discards_stale_async_setups() -> None:
    """Overlapping signing requests and cleanup must not leave stale layers."""
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const code = esbuild.transformSync(fs.readFileSync('src/view-background.ts', 'utf8'), {
  loader: 'ts', format: 'cjs', target: 'es2017',
}).code;
const requests = [];
const hs = {
  states: {
    'image.first': { attributes: { entity_picture: '/first' } },
    'image.second': { attributes: { entity_picture: '/second' } },
    'image.third': { attributes: { entity_picture: '/third' } },
  },
  callWS(message) { return new Promise(resolve => requests.push({ message, resolve })); },
};
const elements = [];
const styles = new Map();
const drawer = { isConnected: true, querySelector: () => null };
global.window = {
  getComputedStyle: () => ({ getPropertyValue: name => styles.get(name) || '' }),
  Image: class {},
};
global.document = {
  createElement() {
    return {
      style: { cssText: '' },
      setAttribute() {},
      attachShadow() { this.shadowRoot = { appendChild() {} }; },
      remove() { const index = elements.indexOf(this); if (index >= 0) elements.splice(index, 1); },
    };
  },
  body: { prepend(element) { elements.unshift(element); } },
};
const mockRequire = name => {
  if (name === '@watchable/unpromise') return { Unpromise: { race: Promise.race.bind(Promise) } };
  if (name === './helpers/hass') return { hass: async () => hs };
  if (name === './helpers/apply_uix') return { apply_uix() {} };
  if (name === './helpers/theme-media-source') return { readMediaSourceCssValue: value => value };
  return require(name);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(mockRequire, mod, mod.exports);
const flush = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  styles.set('--uix-view-background-image-entity', 'image.first');
  const first = mod.exports.manageViewBackground(drawer);
  await flush();
  styles.set('--uix-view-background-image-entity', 'image.second');
  const second = mod.exports.manageViewBackground(drawer);
  await flush();
  assert.equal(requests.length, 2);
  requests[1].resolve({ path: '/signed-second' });
  await second;
  assert.equal(elements.length, 1);
  requests[0].resolve({ path: '/signed-first' });
  await first;
  assert.equal(elements.length, 1);
  styles.set('--uix-view-background-image-entity', 'image.third');
  const third = mod.exports.manageViewBackground(drawer);
  await flush();
  assert.equal(requests.length, 3);
  drawer.isConnected = false;
  mod.exports.cleanupViewBackground(drawer);
  requests[2].resolve({ path: '/signed-third' });
  await third;
  assert.equal(elements.length, 0);
  await mod.exports.manageViewBackground(drawer);
  assert.equal(requests.length, 3);
})().catch(error => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=Path(__file__).resolve().parent.parent.parent,
        check=True,
        text=True,
    )

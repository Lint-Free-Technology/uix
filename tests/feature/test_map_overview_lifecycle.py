from __future__ import annotations

import subprocess
from pathlib import Path


def test_map_overview_refreshes_and_resubscribes_after_reconnection() -> None:
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const code = esbuild.transformSync(fs.readFileSync('src/patch/hui-map-overview.ts', 'utf8'), {
  loader: 'ts', format: 'cjs', target: 'es2017',
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
}).code;
const patches = {};
const subscriptions = new Map();
const mediaCallbacks = new Map();
let picture = '/before.jpg';
let renders = 0;
global.HTMLElement = class {};
global.window = {
  uixCoordinator: {
    _registerImageForEntityCallback(el, name, callback) { subscriptions.set(name, callback); },
    _unregisterImageForEntityCallback(el, name) { subscriptions.delete(name); },
    _registerMediaSourceImageCallback(el, callback) { mediaCallbacks.set(el, callback); },
    _unregisterMediaSourceImageCallback(el) { mediaCallbacks.delete(el); },
  },
  getComputedStyle: () => ({ getPropertyValue: () => picture }),
  setTimeout() {},
};
const mockRequire = name => {
  if (name === '../helpers/patch_function') return { patch_element: tag => cls => { patches[tag] = cls; } };
  if (name === '../helpers/raf') return { nextAnimationFrame: async () => {} };
  if (name === '../helpers/theme-media-source') return { readMediaSourceCssValue: value => value };
  return require(name);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(mockRequire, mod, mod.exports);
const MapOverview = patches['hui-map-overview'];
const map = new MapOverview();
map.isConnected = true;
map.addController = controller => { map.controller = controller; };
map.requestUpdate = () => { renders++; };
const entity = { entity_id: 'person.example', attributes: {} };
let displayed;
const render = () => map.render(() => map._renderEntity(value => { displayed = value.attributes.entity_picture; }, entity));
render();
assert.equal(displayed, '/before.jpg');
assert.equal(subscriptions.has('--uix-image-for-person_example'), true);
map.isConnected = false;
map.controller.hostDisconnected();
assert.equal(subscriptions.size, 0);
assert.equal(mediaCallbacks.size, 0);
picture = '/changed-while-detached.jpg';
map.isConnected = true;
map.controller.hostConnected();
assert.equal(renders, 1);
assert.equal(mediaCallbacks.has(map), true);
render();
assert.equal(displayed, '/changed-while-detached.jpg');
assert.equal(subscriptions.has('--uix-image-for-person_example'), true);
""",
        ],
        cwd=Path(__file__).resolve().parent.parent.parent,
        check=True,
        text=True,
    )

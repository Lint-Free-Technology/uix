from __future__ import annotations

import subprocess
from pathlib import Path


def test_detached_image_does_not_register_or_retain_media_listener() -> None:
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const code = esbuild.transformSync(fs.readFileSync('src/patch/ha-entity-picture.ts', 'utf8'), {
  loader: 'ts', format: 'cjs', target: 'es2017',
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
}).code;
const patches = {};
const timers = new Map();
const listeners = new Map();
let nextTimer = 1;
let resumeFrame;
let imagePath = '';
global.setTimeout = callback => { const id = nextTimer++; timers.set(id, callback); return id; };
global.clearTimeout = id => timers.delete(id);
global.window = {
  uixCoordinator: {
    _registerMediaSourceImageCallback(el, callback) { if (el.isConnected) listeners.set(el, callback); },
    _unregisterMediaSourceImageCallback(el) { listeners.delete(el); },
  },
  setTimeout: global.setTimeout,
  getComputedStyle: () => ({ getPropertyValue: name => name === '--uix-image' ? imagePath : '' }),
};
global.document = { querySelector: () => ({ hass: { hassUrl: value => value } }) };
const mockRequire = name => {
  if (name === '../helpers/apply_uix') return { ModdedElement: class {}, apply_uix() {} };
  if (name === '../helpers/patch_function') return {
    patch_element: tag => cls => { patches[tag] = cls; }, patch_getter() {},
  };
  if (name === '../helpers/raf') return {
    UIX_PATCH_DEBOUNCE_MS: 1,
    nextAnimationFrame: () => new Promise(resolve => { resumeFrame = resolve; }),
  };
  if (name === '../uix') return {};
  if (name === '../helpers/theme-media-source') return { readMediaSourceCssValue: value => value };
  return require(name);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(mockRequire, mod, mod.exports);
const flush = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  const Tile = patches['ha-tile-icon'];
  const tile = new Tile();
  tile.isConnected = true;
  tile.tagName = 'HA-TILE-ICON';
  tile.closest = () => null;
  tile.querySelector = () => null;
  tile.addController = controller => { tile.controller = controller; };
  tile.updated(() => {});
  const staleCallback = [...timers.values()][0];
  tile.isConnected = false;
  staleCallback();
  await flush();
  assert.equal(listeners.size, 0);
  assert.ok(tile.controller);
  timers.clear();

  // A first bind while detached must still arrange a reconnect refresh.
  imagePath = '/first-connection.jpg';
  tile.isConnected = true;
  tile.controller.hostConnected();
  assert.equal(listeners.size, 1);
  const firstRefresh = [...timers.values()][0];
  timers.clear();
  firstRefresh();
  assert.equal(tile.imageUrl, '/first-connection.jpg');
  tile.isConnected = false;
  tile.controller.hostDisconnected();
  assert.equal(listeners.size, 0);

  tile.isConnected = true;
  tile.updated(() => {});
  const callback = [...timers.values()][0];
  timers.clear();
  callback();
  assert.equal(listeners.size, 1);
  tile.isConnected = false;
  tile.controller.hostDisconnected();
  assert.equal(listeners.size, 0);
  resumeFrame();
  await flush();
  assert.equal(timers.size, 0);
  tile.isConnected = true;
  tile.controller.hostConnected();
  assert.equal(listeners.size, 1);
  imagePath = '/changed-while-detached.jpg';
  const refresh = [...timers.values()][0];
  timers.clear();
  refresh();
  assert.equal(tile.imageUrl, '/changed-while-detached.jpg');
  tile.isConnected = false;
  tile.controller.hostDisconnected();
  imagePath = '';
  tile.isConnected = true;
  tile.controller.hostConnected();
  const clear = [...timers.values()][0];
  timers.clear();
  clear();
  assert.equal(tile.imageUrl, undefined);
})().catch(error => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=Path(__file__).resolve().parent.parent.parent,
        check=True,
        text=True,
    )


def test_coordinator_prunes_disconnected_media_image_consumers() -> None:
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const { outputFiles } = esbuild.buildSync({
  entryPoints: ['src/coordinator/image.ts'], bundle: true,
  platform: 'node', format: 'cjs', write: false,
});
const handlers = {};
global.window = {
  setInterval: callback => { handlers.cleanup = callback; return 1; },
  addEventListener: (name, callback) => { handlers[name] = callback; },
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', outputFiles[0].text)(require, mod, mod.exports);
const Coordinator = mod.exports.ImageMixin(class {});
const coordinator = new Coordinator();
const el = { isConnected: true };
let updates = 0;
coordinator._registerMediaSourceImageCallback(el, () => updates++);
handlers['uix-media-source-update']();
assert.equal(updates, 1);
el.isConnected = false;
handlers.cleanup();
handlers['uix-media-source-update']();
assert.equal(updates, 1);
assert.equal(coordinator._mediaSourceImageCallbacks.size, 0);
el.isConnected = true;
coordinator._registerMediaSourceImageCallback(el, () => updates++);
handlers['uix-media-source-update']();
assert.equal(updates, 2);
""",
        ],
        cwd=Path(__file__).resolve().parent.parent.parent,
        check=True,
        text=True,
    )

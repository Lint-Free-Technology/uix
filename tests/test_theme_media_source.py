from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent


def test_theme_media_source_lifecycle() -> None:
    """Exercise template updates, stale resolutions, failures and theme changes."""
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const source = fs.readFileSync('src/helpers/theme-media-source.ts', 'utf8');
const compiled = esbuild.transformSync(source, { loader: 'ts', format: 'cjs', target: 'es2017' }).code;
const callbacks = [];
const requests = [];
const timers = new Map();
let nextTimer = 1;
let unsubscribed = 0;
let subscriptionFailures = 0;
const listeners = {};
const properties = new Map();
global.CustomEvent = class { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } };
global.window = {
  addEventListener(type, callback) { (listeners[`window:${type}`] ??= []).push(callback); },
  dispatchEvent(event) { for (const callback of listeners[`window:${event.type}`] || []) callback(event); },
  setTimeout(callback, delay) { const id = nextTimer++; timers.set(id, { callback, delay }); return id; },
  clearTimeout(id) { timers.delete(id); },
};
global.document = {
  hidden: false,
  addEventListener(type, callback) { (listeners[`document:${type}`] ??= []).push(callback); },
  documentElement: { style: {
    getPropertyValue(name) { return properties.get(name) || ''; },
    setProperty(name, value) { properties.set(name, value); },
    removeProperty(name) { properties.delete(name); },
  } },
};
const hs = {
  connection: { async subscribeMessage(callback) {
    if (subscriptionFailures > 0) { subscriptionFailures--; throw new Error('disconnected'); }
    callbacks.push(callback); return async () => { unsubscribed++; };
  } },
  callWS(message) { return new Promise((resolve, reject) => requests.push({ message, resolve, reject })); },
};
const mockRequire = (name) => {
  if (name === './hass') return { hass: async () => hs, isFramePanel: () => false };
  if (name === './panel') return { getPanelState: async () => ({ panel: {} }), getKnownPanelState: () => ({ panel: {} }) };
  if (name === './templates') return { standardTemplateVariables: (_hs, _variables, panel) => panel };
  if (name === './theme_utils') return { normalizeThemeName: (value) => value };
  return require(name);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', compiled)(mockRequire, mod, mod.exports);
const { ThemeMediaSource, readMediaSourceCssValue } = mod.exports;
const registry = new ThemeMediaSource();
const update = (config, darkMode = false) => registry.update({
  theme: 'Test', darkMode,
  themes: { Test: { 'uix-media-source': config } },
});
const flush = () => new Promise(resolve => setImmediate(resolve));
const plain = '--uix-media-source-person';
const image = `${plain}-url`;
let changes = 0;
window.addEventListener('uix-media-source-update', () => changes++);
(async () => {
  update('person:\n  template: "{{ states(\'sensor.image\') }}"\n  refresh: 6h');
  await flush();
  assert.equal(callbacks.length, 1);
  callbacks[0]({ result: 'media-source://media_source/local/a.jpg' });
  callbacks[0]({ result: 'media-source://media_source/local/b.jpg' });
  await flush();
  assert.equal(requests.length, 2);
  requests[1].resolve({ url: '/media/local/b.jpg?authSig=new' });
  await flush();
  assert.equal(readMediaSourceCssValue(properties.get(plain)), '/media/local/b.jpg?authSig=new');
  assert.equal(properties.get(image), 'url("/media/local/b.jpg?authSig=new")');
  assert.equal([...timers.values()][0].delay, 6 * 60 * 60 * 1000);
  requests[0].resolve({ url: '/media/local/a.jpg?authSig=old' });
  await flush();
  assert.equal(properties.get(image), 'url("/media/local/b.jpg?authSig=new")');
  callbacks[0]({ result: '' });
  assert.equal(properties.has(plain), false);
  assert.equal(properties.has(image), false);
  assert.equal(timers.size, 0);
  callbacks[0]({ result: 'media-source://media_source/local/c.jpg' });
  await flush();
  requests[2].reject(new Error('unavailable'));
  await flush();
  assert.equal(properties.has(plain), false);
  assert.equal([...timers.values()][0].delay, 60000);
  const retry = [...timers.values()][0].callback;
  timers.clear();
  retry();
  await flush();
  requests[3].resolve({ url: '/media/local/c.jpg?authSig=retry' });
  await flush();
  assert.equal(properties.get(image), 'url("/media/local/c.jpg?authSig=retry")');
  update('{}');
  assert.equal(properties.size, 0);
  assert.equal(timers.size, 0);
  assert.equal(unsubscribed, 1);
  assert.ok(changes >= 4);
  callbacks[0]({ result: 'media-source://media_source/local/late.jpg' });
  await flush();
  assert.equal(requests.length, 4);
  subscriptionFailures = 1;
  update('person: "{{ states(\'sensor.image\') }}"');
  await flush();
  assert.equal(callbacks.length, 1);
  assert.equal([...timers.values()][0].delay, 60000);
  registry.refresh();
  await flush();
  assert.equal(callbacks.length, 2);
  assert.equal(timers.size, 0);
  callbacks[1]({ result: 'media-source://media_source/local/reconnected.jpg' });
  await flush();
  assert.equal(requests.length, 5);
  update('{}');
  requests[4].resolve({ url: '/media/local/reconnected.jpg' });
  await flush();
  assert.equal(properties.size, 0);
  assert.equal(timers.size, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=REPO_ROOT,
        check=True,
        text=True,
    )

from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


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
const messages = [];
const debugLogs = [];
console.groupCollapsed = (...args) => debugLogs.push(args.join(' '));
console.groupEnd = () => {};
console.log = () => {};
const requests = [];
const timers = new Map();
let nextTimer = 1;
let unsubscribed = 0;
let subscriptionFailures = 0;
let deferSubscription = false;
let rejectSubscription;
const listeners = {};
const properties = new Map();
global.CustomEvent = class { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } };
global.window = {
  uix_template_cache: {},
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
  user: { name: 'Test' },
  connection: { async subscribeMessage(callback, message) {
    if (subscriptionFailures > 0) { subscriptionFailures--; throw new Error('disconnected'); }
    callbacks.push(callback); messages.push(message);
    if (deferSubscription) return new Promise((_resolve, reject) => { rejectSubscription = reject; });
    return async () => { unsubscribed++; };
  } },
  callWS(message) { return new Promise((resolve, reject) => requests.push({ message, resolve, reject })); },
};
const templateSource = fs.readFileSync('src/helpers/templates.ts', 'utf8');
const templateCode = esbuild.transformSync(templateSource, { loader: 'ts', format: 'cjs', target: 'es2017' }).code;
const templateModule = { exports: {} };
new Function('require', 'module', 'exports', templateCode)((name) => {
  if (name === './hass') return { hass: async () => hs, isFramePanel: () => false };
  if (name === './panel') return { getPanelState: async () => ({ panel: {} }), getKnownPanelState: () => ({ panel: {} }) };
  if (name === './browser_id') return { BrowserID: () => 'browser' };
  return require(name);
}, templateModule, templateModule.exports);
const macroSource = fs.readFileSync('src/helpers/macros.ts', 'utf8');
const macroCode = esbuild.transformSync(macroSource, { loader: 'ts', format: 'cjs', target: 'es2017' }).code;
const macroModule = { exports: {} };
new Function('require', 'module', 'exports', macroCode)((name) => {
  return require(name);
}, macroModule, macroModule.exports);
const mockRequire = (name) => {
  if (name === './hass') return { hass: async () => hs, isFramePanel: () => false };
  if (name === './panel') return { getPanelState: async () => ({ panel: {} }), getKnownPanelState: () => ({ panel: {} }) };
  if (name === './templates') return templateModule.exports;
  if (name === './macros') return macroModule.exports;
  if (name === './theme_utils') return { normalizeThemeName: (value) => value };
  return require(name);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', compiled)(mockRequire, mod, mod.exports);
const { ThemeMediaSource, readMediaSourceCssValue } = mod.exports;
const registry = new ThemeMediaSource();
const update = (config, darkMode = false, macros = undefined) => registry.update({
  theme: 'Test', darkMode,
  themes: { Test: { 'uix-media-source': config, 'uix-macros-yaml': macros } },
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
  await flush();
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
  const config = `person: "{{ picture() }} {# uix.debug #}"`;
  update(config, false, `picture:\n  template: media-source://media_source/local/first.jpg`);
  await flush();
  assert.match(messages[2].template, /macro picture/);
  assert.match(messages[2].template, /first.jpg/);
  assert.equal(messages[2].report_errors, true);
  assert.ok(debugLogs.includes('UIX: Binding template'));
  callbacks[2]({ result: 'media-source://media_source/local/first.jpg' });
  await flush();
  assert.ok(debugLogs.includes('UIX: Template updated'));
  update(config, false, `picture:\n  template: media-source://media_source/local/second.jpg`);
  await flush();
  assert.match(messages[3].template, /second.jpg/);
  callbacks[2]({ result: 'media-source://media_source/local/stale.jpg' });
  await flush();
  assert.equal(requests.length, 6);
  update('{}');
  await flush();
  assert.equal(unsubscribed, 4);
  assert.equal(timers.size, 0);

  // A failing media subscription must not orphan an ordinary template
  // consumer with identical template text and variables.
  const shared = `{{ states('sensor.shared') }}`;
  const consumerValues = [];
  const consumer = value => consumerValues.push(value);
  await templateModule.exports.bind_template(consumer, shared, {});
  const sharedIndex = callbacks.length - 1;
  subscriptionFailures = 1;
  update(`person: "${shared}"`);
  await flush();
  assert.equal(callbacks.length, sharedIndex + 1);
  callbacks[sharedIndex]({ result: 'shared value' });
  assert.equal(consumerValues[consumerValues.length - 1], 'shared value');
  assert.equal([...timers.values()][0].delay, 60000);
  registry.refresh();
  await flush();
  const replacementIndex = callbacks.length - 1;
  assert.equal(replacementIndex, sharedIndex + 1);
  callbacks[replacementIndex]({ result: 'media-source://media_source/local/current.jpg' });
  await flush();
  assert.equal(requests.length, 7);
  for (const listener of listeners['document:uix-update']) {
    listener(new CustomEvent('uix-update', { detail: { variablesChanged: true } }));
  }
  await flush();
  assert.equal(unsubscribed, 5);
  assert.equal(callbacks.length, replacementIndex + 2);
  callbacks[replacementIndex]({ result: 'media-source://media_source/local/stale-rebind.jpg' });
  await flush();
  assert.equal(requests.length, 7);
  update('{}');
  await flush();
  assert.equal(unsubscribed, 6);
  callbacks[sharedIndex]({ result: 'still subscribed' });
  assert.equal(consumerValues[consumerValues.length - 1], 'still subscribed');
  templateModule.exports.unbind_template(consumer, true);
  await flush();
  assert.equal(unsubscribed, 7);
  assert.equal(timers.size, 0);

  // An awaited failure must not delete a shared cache and orphan its callbacks.
  deferSubscription = true;
  const first = () => {};
  const second = () => {};
  const failingTemplate = "{{ states('sensor.failure') }}";
  await templateModule.exports.bind_template(first, failingTemplate, {});
  const pending = templateModule.exports.bind_template(second, failingTemplate, {}, '', false, true);
  pending.catch(() => {});
  await flush();
  const sharedCache = Object.values(window.uix_template_cache).find(entry => entry.template === failingTemplate);
  assert.equal(sharedCache.callbacks.size, 2);
  rejectSubscription(new Error('disconnected'));
  await assert.rejects(pending, /disconnected/);
  assert.ok(Object.values(window.uix_template_cache).includes(sharedCache));
  assert.equal(sharedCache.callbacks.size, 2);
  templateModule.exports.unbind_template(first, true);
  templateModule.exports.unbind_template(second, true);
  assert.equal(Object.values(window.uix_template_cache).includes(sharedCache), false);

  // Identical non-shared bindings use distinct keys and both tear down.
  deferSubscription = false;
  const privateFirst = () => {};
  const privateSecond = () => {};
  await templateModule.exports.bind_template(privateFirst, shared, {}, '', false, true, true);
  await templateModule.exports.bind_template(privateSecond, shared, {}, '', false, true, true);
  const privateKeys = Object.getOwnPropertySymbols(window.uix_template_cache);
  assert.equal(privateKeys.length, 2);
  assert.notEqual(privateKeys[0], privateKeys[1]);
  templateModule.exports.unbind_template(privateFirst, true);
  templateModule.exports.unbind_template(privateSecond, true);
  await flush();
  assert.equal(Object.getOwnPropertySymbols(window.uix_template_cache).length, 0);
  assert.equal(unsubscribed, 9);
})().catch(error => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=REPO_ROOT,
        check=True,
        text=True,
    )

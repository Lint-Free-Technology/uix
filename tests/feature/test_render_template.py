"""One-shot template subscriptions handle results, errors and cleanup."""

import subprocess
from pathlib import Path


def test_one_shot_template_subscription() -> None:
    subprocess.run(
        ["node", "-e", r"""
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
global.window = { uix_template_cache: {} };
const timers = new Map();
let nextTimer = 0;
global.setTimeout = (fn, delay) => { const id = ++nextTimer; timers.set(id, { fn, delay }); return id; };
global.clearTimeout = id => timers.delete(id);
const warnings = [];
console.warn = (...args) => warnings.push(args);
let callback, request, resolveSubscription, rejectSubscription, unsubscribed = 0;
const hs = { user: { name: 'Tablet' }, connection: {
  subscribeMessage(cb, msg) {
    callback = cb; request = msg;
    return new Promise((resolve, reject) => { resolveSubscription = resolve; rejectSubscription = reject; });
  },
} };
const code = esbuild.transformSync(fs.readFileSync('src/helpers/templates.ts', 'utf8'), { loader: 'ts', format: 'cjs', target: 'es2017' }).code;
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './hass') return { hass: async () => hs };
  if (name === './browser_id') return { BrowserID: () => 'tablet' };
  if (name === './panel') return { getKnownPanelState: () => ({ panel: { title: 'Dashboard' }, hash: 'view' }) };
  throw Error(name);
}, mod, mod.exports);
const render = mod.exports.render_template;
const flush = () => new Promise(resolve => setImmediate(resolve));
const unsubscribe = async () => { unsubscribed++; };
(async () => {
  const variables = { config: { element: { entity: 'light.bed_light' } } };
  const first = render('{{ entity_name(config.element.entity) }}', variables, true);
  await flush();
  assert.deepEqual(request, { type: 'render_template', template: '{{ entity_name(config.element.entity) }}',
    variables: { user: 'Tablet', browser: 'tablet', panel: { title: 'Dashboard' }, hash: 'view', ...variables },
    strict: true, report_errors: true });
  callback({ level: 'WARNING', error: 'template warning' });
  assert.match(warnings[0][1], /template warning/);
  callback({ result: 'Bed Light' });
  assert.equal(await first, 'Bed Light');
  resolveSubscription(unsubscribe); // A result can arrive before subscription setup completes.
  await flush();
  assert.equal(unsubscribed, 1);
  assert.equal(timers.size, 0);

  const invalid = render('{{ bad }}');
  await flush();
  resolveSubscription(unsubscribe);
  callback({ level: 'ERROR', error: 'UndefinedError: bad is undefined' });
  await assert.rejects(invalid, /UndefinedError/);
  await flush();
  assert.equal(unsubscribed, 2);

  const disconnected = render('{{ user }}');
  await flush();
  assert.deepEqual(request.variables, {});
  rejectSubscription(new Error('connection lost'));
  await assert.rejects(disconnected, /connection lost/);
  await flush();
  assert.equal(unsubscribed, 2);

  const timedOut = render('{{ user }}');
  await flush();
  const timer = [...timers.values()][0];
  assert.equal(timer.delay, 15000);
  timer.fn();
  await assert.rejects(timedOut, /Timed out/);
  resolveSubscription(unsubscribe);
  await flush();
  assert.equal(unsubscribed, 3);
  assert.equal(timers.size, 0);

  for (const value of [1, true, null, { key: [1, 2] }, ['a', 'b']]) {
    const native = render('{{ value }}', {}, false, { nativeResult: true, strict: false });
    await flush();
    assert.equal(request.strict, false);
    callback({ result: value });
    resolveSubscription(unsubscribe);
    assert.deepEqual(await native, value);
    await flush();
  }
  assert.equal(mod.exports.templateResultAsText(1), '1');
  assert.equal(mod.exports.templateResultAsText(true), 'True');
  assert.equal(mod.exports.templateResultAsText(null), 'None');
  assert.equal(mod.exports.templateResultAsText({ key: [1, 2] }), '{"key":[1,2]}');
  assert.equal(unsubscribed, 8);
})().catch(error => { console.error(error); process.exitCode = 1; });
"""],
        cwd=Path(__file__).resolve().parent.parent.parent,
        check=True,
        text=True,
    )

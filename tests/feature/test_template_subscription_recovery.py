from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_shared_template_subscription_recovery() -> None:
    """Recover shared subscriptions without losing consumers or reviving old bindings."""
    subprocess.run(
        [
            "node",
            "-e",
            r"""
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const fs = require('node:fs');
const code = esbuild.transformSync(fs.readFileSync('src/helpers/templates.ts', 'utf8'), {
  loader: 'ts', format: 'cjs', target: 'es2017',
}).code;
const timers = new Map();
let nextTimer = 1;
global.window = {
  uix_template_cache: {},
  setTimeout(fn, delay, ...args) { const id = nextTimer++; timers.set(id, { fn: () => fn(...args), delay }); return id; },
  clearTimeout(id) { timers.delete(id); },
};
global.clearTimeout = window.clearTimeout;
global.document = { hidden: false };
const subscriptions = [];
let unsubscribed = 0;
const hs = { user: { name: 'Test' }, connection: {
  subscribeMessage(callback, message) {
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    subscriptions.push({ callback, message, resolve, reject });
    return promise;
  },
} };
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)((name) => {
  if (name === './hass') return { hass: async () => hs };
  if (name === './browser_id') return { BrowserID: () => 'browser' };
  if (name === './panel') return { getPanelState: async () => ({ panel: {} }), getKnownPanelState: () => ({ panel: {} }) };
  return require(name);
}, mod, mod.exports);
const { bind_template, unbind_template } = mod.exports;
const flush = () => new Promise(resolve => setImmediate(resolve));
const retry = delay => {
  const item = [...timers].find(([, timer]) => timer.delay === delay);
  assert.ok(item, 'expected a retry timer');
  timers.delete(item[0]);
  item[1].fn();
};
const unsubscribe = async () => { unsubscribed++; };
(async () => {
  const firstValues = [], secondValues = [], thirdValues = [];
  const first = value => firstValues.push(value);
  const second = value => secondValues.push(value);
  const third = value => thirdValues.push(value);
  await bind_template(first, '{{ states("sensor.test") }}', {});
  await bind_template(second, '{{ states("sensor.test") }}', {});
  assert.equal(subscriptions.length, 1);
  subscriptions[0].reject(new Error('disconnected'));
  await flush();
  assert.equal([...timers.values()].filter(timer => timer.delay === 5000).length, 1);
  await bind_template(third, '{{ states("sensor.test") }}', {});
  assert.equal([...timers.values()].filter(timer => timer.delay === 5000).length, 1);
  retry(5000);
  await flush();
  assert.equal(subscriptions.length, 2);
  subscriptions[1].reject(new Error('still disconnected'));
  await flush();
  retry(10000);
  await flush();
  assert.equal(subscriptions.length, 3);
  subscriptions[2].resolve(unsubscribe);
  await flush();
  subscriptions[0].callback({ result: 'stale' });
  subscriptions[1].callback({ result: 'stale' });
  subscriptions[2].callback({ result: 'restored' });
  assert.deepEqual(firstValues, ['', 'restored']);
  assert.deepEqual(secondValues, ['', 'restored']);
  assert.deepEqual(thirdValues, ['', 'restored']);
  unbind_template(first, true);
  unbind_template(second, true);
  unbind_template(third, true);
  await flush();
  assert.equal(unsubscribed, 1);
  assert.equal(timers.size, 0);

  // Stop retrying when the last consumer leaves, and resume if it returns
  // during the normal cache cooldown.
  const returning = () => {};
  await bind_template(returning, '{{ 2 }}', {});
  subscriptions[3].reject(new Error('disconnected'));
  await flush();
  unbind_template(returning);
  assert.deepEqual([...timers.values()].map(timer => timer.delay), [20000]);
  await bind_template(returning, '{{ 2 }}', {});
  assert.deepEqual([...timers.values()].map(timer => timer.delay), [5000]);
  unbind_template(returning, true);
  await flush();
  assert.equal(timers.size, 0);

  // A pending subscription rejected after removal must not schedule a retry
  // or affect a replacement cache for the same template.
  const old = () => {}, replacement = () => {};
  await bind_template(old, '{{ 3 }}', {});
  unbind_template(old, true);
  await bind_template(replacement, '{{ 3 }}', {});
  subscriptions[4].reject(new Error('late failure'));
  subscriptions[5].resolve(unsubscribe);
  await flush();
  assert.equal(timers.size, 0);
  unbind_template(replacement, true);
  await flush();
  assert.equal(unsubscribed, 2);

  // Removing a consumer while a retry is pending unsubscribes it if the
  // retry later succeeds, and ignores events from that old attempt.
  const pendingValues = [];
  const pendingConsumer = value => pendingValues.push(value);
  await bind_template(pendingConsumer, '{{ 4 }}', {});
  subscriptions[6].reject(new Error('disconnected'));
  await flush();
  retry(5000);
  await flush();
  unbind_template(pendingConsumer, true);
  subscriptions[7].resolve(unsubscribe);
  await flush();
  subscriptions[7].callback({ result: 'late' });
  assert.deepEqual(pendingValues, ['']);
  assert.equal(unsubscribed, 3);
  assert.equal(timers.size, 0);

  // Persistent failures back off to one minute and do not exceed the cap.
  const backoffConsumer = () => {};
  await bind_template(backoffConsumer, '{{ 5 }}', {});
  subscriptions[8].reject(new Error('disconnected'));
  await flush();
  for (const delay of [5000, 10000, 20000, 40000, 60000, 60000]) {
    retry(delay);
    await flush();
    subscriptions[subscriptions.length - 1].reject(new Error('still disconnected'));
    await flush();
  }
  assert.deepEqual([...timers.values()].map(timer => timer.delay), [60000]);
  unbind_template(backoffConsumer, true);
  assert.equal(timers.size, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
""",
        ],
        cwd=REPO_ROOT,
        check=True,
        text=True,
    )

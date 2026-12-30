"""Regression coverage for lock overlays and policy refreshes."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


def test_dynamic_refresh_preserves_display_and_open_code_challenge():
    subprocess.run(["node", "-e", r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
global.HTMLElement = class {};
let state = { requiresUnlock: true, blocked: false, codeFormat: 'number', confirmation: false, dynamic: true };
let resolveStatus;
let resolveChallenge;
let deferStatus = false;
let timers = [];
global.setTimeout = fn => { timers.push(fn); return fn; };
global.clearTimeout = fn => { timers = timers.filter(timer => timer !== fn); };
const getLockAccessState = () => deferStatus ? new Promise(resolve => { resolveStatus = resolve; }) : Promise.resolve({ ...state });
const requestLockAccess = () => new Promise(resolve => { resolveChallenge = resolve; });
const { code } = esbuild.transformSync(fs.readFileSync(process.argv[1], 'utf8'), { loader: 'ts', format: 'cjs' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './action-handler') return { actionHandlerBind() {} };
  if (name === '../common/parse-duration') return { parseDuration: () => 10000 };
  if (name === '../hass') return { hass: () => new Promise(() => {}) };
  if (name === '../../helpers/dom/lock-target-adapters') return {};
  if (name === '../lock-access') return { getLockAccessState, requestLockAccess, createLockRetryState: () => ({ retryCount: 0, retryUntil: 0 }) };
  throw new Error(name);
}, mod, mod.exports);
const flush = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  const overlayStyles = {};
  const overlay = {
    style: { setProperty: (key, value) => { overlayStyles[key] = value; } },
    setAttribute() {}, appendChild() {}, addEventListener() {},
  };
  global.document = { createElement: tag => tag === 'div' ? overlay : {} };
  global.window = { getComputedStyle: () => ({ position: 'relative' }) };
  const target = { querySelector: () => null, appendChild() {} };
  const touchLock = new mod.exports.UixLockOverlay({ id: 'touch-test', getUser: () => undefined });
  touchLock.adapter = {};
  touchLock.update = () => {};
  touchLock.observeBorderCoverage = () => {};
  assert.equal(touchLock.attach(target), overlay);
  assert.equal(overlayStyles['touch-action'], undefined, 'the overlay must not block browser touch scrolling');
  assert.equal(overlayStyles['z-index'], 'var(--uix-lock-z-index, 3)', 'the default overlay layer must stay below the dashboard header');

  const lock = new mod.exports.UixLockOverlay({ id: 'test', getUser: () => ({ is_admin: true }) });
  lock.configure({ locks: [{ code: '1234', confirmation: 'before' }] });
  lock.retryState.retryCount = 1;
  lock.retryState.retryUntil = 12345;
  lock.configure({ locks: [{ code: '1234', confirmation: 'after', retry_action: { action: 'test' } }] });
  assert.equal(lock.retryState.retryCount, 1);
  assert.equal(lock.retryState.retryUntil, 12345);
  lock.configure({ locks: null });
  assert.equal(lock.retryState.retryCount, 0);
  const styles = {};
  lock.overlay = { style: { setProperty: (key, value) => { styles[key] = value; }, removeProperty: key => { delete styles[key]; } } };
  lock.configure({ secure_locks: ['test4'], action: 'hold', duration: '10s' });
  await flush();
  const attempt = lock.handleUnlockAttempt();
  lock.refreshDynamic();
  timers.shift()();
  await flush();
  resolveChallenge(true);
  await attempt;
  assert.equal(lock.unlocked, true, 'an unchanged dynamic policy must not invalidate a correct code');
  assert.equal(styles['pointer-events'], 'none');

  lock.unlocked = false;
  state = { requiresUnlock: false, blocked: false, dynamic: true };
  lock.refreshAccess(true);
  await flush();
  assert.equal(styles.display, 'none');
  deferStatus = true;
  lock.refreshDynamic();
  timers.pop()();
  assert.equal(styles.display, 'none', 'an inactive lock must not flash while status is pending');
  resolveStatus({ ...state });
  await flush();
  assert.equal(styles.display, 'none');

  deferStatus = false;
  state = { requiresUnlock: true, blocked: false, codeFormat: 'number', confirmation: false, dynamic: true };
  lock.refreshAccess(true);
  await flush();
  const staleAttempt = lock.handleUnlockAttempt();
  state = { requiresUnlock: false, blocked: true, dynamic: true };
  lock.refreshAccess(true);
  await flush();
  resolveChallenge(true);
  await staleAttempt;
  assert.equal(lock.unlocked, false, 'a changed policy must invalidate an open challenge');
  assert.equal(styles['pointer-events'], 'all');
})().catch(error => { console.error(error); process.exitCode = 1; });
""", str(ROOT / "src/helpers/dom/lock-overlay.ts")], cwd=ROOT, check=True)

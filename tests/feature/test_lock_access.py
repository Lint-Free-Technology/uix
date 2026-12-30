"""Frontend lock access delegates decisions and code checks to Home Assistant."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent
LOCK_ACCESS_TS = REPO_ROOT / "src" / "helpers" / "lock-access.ts"


def test_frontend_uses_backend_status_and_verification() -> None:
    output = subprocess.check_output(
        ["node", "-e", r"""
const fs = require('fs');
const esbuild = require('esbuild');
const requests = [];
const hs = { callWS: async msg => {
  requests.push(msg);
  if (msg.type === 'uix/lock/status') return { state: 'challenge', code_format: 'number', confirmation: false };
  return { allowed: msg.password === '1234' };
} };
global.window = { loadCardHelpers: async () => ({
  showEnterCodeDialog: async () => '1234', showAlertDialog: async () => {},
}) };
const { code } = esbuild.transformSync(fs.readFileSync(process.argv[1], 'utf8'), { loader: 'ts', format: 'cjs' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './browser_id') return { BrowserID: () => 'wall-tablet' };
  if (name === './hass') return { hass: async () => hs };
  if (name === './common/parse-duration') return { parseDuration: value => typeof value === 'number' ? value : 0 };
  if (name === './templates') return { hasTemplate: value => value.includes('{{'), render_template: async value => value };
  throw new Error(`Unexpected import: ${name}`);
}, mod, mod.exports);
(async () => {
  const config = { secure_locks: 'household' };
  const result = await mod.exports.requestLockAccess({ config, anchor: {} });
  const invalid = await mod.exports.getLockAccessState({ locks: 'bad' });
  hs.callWS = async () => { throw new Error('offline'); };
  const offline = await mod.exports.getLockAccessState(config);
  process.stdout.write(JSON.stringify({ result, invalid, offline, requests }));
})().catch(error => { console.error(error); process.exit(1); });
""", str(LOCK_ACCESS_TS)], cwd=REPO_ROOT, text=True,
    )
    result = json.loads(output)
    assert result["result"] is True
    assert result["invalid"]["blocked"] is True
    assert result["offline"]["blocked"] is True
    assert result["requests"] == [
        {"type": "uix/lock/status", "locks": ["household"]},
        {"type": "uix/lock/verify", "locks": ["household"], "password": "1234", "browser_id": "wall-tablet"},
    ]


def test_confirmation_templates_use_frontend_context_and_fail_closed() -> None:
    subprocess.run(
        ["node", "-e", r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
let confirmation = { title: '{{ user }}', text: '{{ entity_name(config.element.entity) }}' };
let dialog;
let fail = false;
const calls = [];
const errors = [];
console.error = (...args) => errors.push(args);
const hs = { callWS: async msg => msg.type === 'uix/lock/status'
  ? { state: 'challenge', confirmation } : { allowed: true, confirmation } };
global.window = { loadCardHelpers: async () => ({
  showConfirmationDialog: async (_anchor, options) => { dialog = options; return true; },
}) };
const { code } = esbuild.transformSync(fs.readFileSync(process.argv[1], 'utf8'), { loader: 'ts', format: 'cjs' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './browser_id') return { BrowserID: () => '' };
  if (name === './hass') return { hass: async () => hs };
  if (name === './common/parse-duration') return { parseDuration: value => typeof value === 'number' ? value : 0 };
  if (name === './templates') return {
    hasTemplate: value => value.includes('{{'),
    render_template: async (value, variables, standard) => {
      calls.push({ value, variables, standard });
      if (fail) throw new Error('template error');
      return value.includes('entity_name') ? variables.config.element.entity : 'Dev';
    },
  };
  throw new Error(name);
}, mod, mod.exports);
(async () => {
  const args = { config: { secure_locks: 'first_lock' }, anchor: {},
    templateVariables: { config: { element: { entity: 'light.bed_light' } } } };
  assert.equal(await mod.exports.requestLockAccess(args), true);
  assert.deepEqual(dialog, { title: 'Dev', text: 'light.bed_light' });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].standard, true);
  assert.equal(calls[1].variables.config.element.entity, 'light.bed_light');
  confirmation = '{{ entity_name(config.element.entity) }}';
  assert.equal(await mod.exports.requestLockAccess(args), true);
  assert.equal(dialog.text, 'light.bed_light');
  hs.callWS = async msg => msg.type === 'uix/lock/status'
    ? { state: 'challenge', confirmation: false }
    : { allowed: true, confirmation: 'Updated policy' };
  assert.equal(await mod.exports.requestLockAccess(args), true);
  assert.equal(dialog.text, 'Updated policy');
  hs.callWS = async msg => msg.type === 'uix/lock/status'
    ? { state: 'challenge', confirmation } : { allowed: true, confirmation };
  fail = true;
  dialog = undefined;
  assert.equal(await mod.exports.requestLockAccess(args), false);
  assert.equal(dialog, undefined);
  assert.match(errors[0][0], /lock confirmation template/i);
  assert.match(errors[0][1].message, /template error/);
})().catch(error => { console.error(error); process.exitCode = 1; });
""", str(LOCK_ACCESS_TS)], cwd=REPO_ROOT, check=True,
    )


def test_invalid_locks_show_role_specific_errors_without_logging() -> None:
    subprocess.run(
        ["node", "-e", r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
let status = { state: 'invalid' };
let verify = { allowed: false, invalid: true };
const dialogs = [];
const requests = [];
const hs = { callWS: async msg => { requests.push(msg); return msg.type === 'uix/lock/status' ? status : verify; } };
global.window = { loadCardHelpers: async () => ({
  showAlertDialog: async (_anchor, options) => dialogs.push(options),
  showEnterCodeDialog: async () => '1234',
}) };
const { code } = esbuild.transformSync(fs.readFileSync(process.argv[1], 'utf8'), { loader: 'ts', format: 'cjs' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './browser_id') return { BrowserID: () => '' };
  if (name === './hass') return { hass: async () => hs };
  if (name === './common/parse-duration') return { parseDuration: value => typeof value === 'number' ? value : 0 };
  if (name === './templates') return {};
  throw new Error(name);
}, mod, mod.exports);
(async () => {
  const args = { config: { secure_locks: 'missing' }, anchor: {} };
  assert.equal((await mod.exports.getLockAccessState(args.config)).invalid, true);
  assert.equal(await mod.exports.requestLockAccess({ ...args, user: { is_admin: false } }), false);
  assert.match(dialogs.pop().text, /administrator/i);
  assert.equal(await mod.exports.requestLockAccess({ ...args, user: { is_admin: true } }), false);
  const adminError = dialogs.pop().text;
  assert.match(adminError, /configuration/i);
  assert.match(adminError, /!secret/);
  assert.match(adminError, /secure lock/i);
  status = { state: 'blocked' };
  assert.equal(await mod.exports.requestLockAccess(args), false);
  assert.equal(dialogs.length, 0);
  status = { state: 'challenge', code_format: 'number' };
  assert.equal(await mod.exports.requestLockAccess({ ...args, user: { is_admin: true } }), false);
  assert.match(dialogs.pop().text, /configuration/i);
  const count = requests.length;
  assert.equal(await mod.exports.requestLockAccess({ ...args, config: { locks: [{ code: 'secret' }], secure_locks: 'missing' } }), false);
  assert.equal(requests.length, count);
  assert.match(dialogs.pop().text, /administrator/i);
})().catch(error => { console.error(error); process.exitCode = 1; });
""", str(LOCK_ACCESS_TS)], cwd=REPO_ROOT, check=True,
    )


def test_frontend_locks_preserve_matching_retries_and_actions() -> None:
    subprocess.run(
        ["node", "-e", r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
global.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail; } };
let entered = 'wrong';
const events = [];
const anchor = { dispatchEvent: event => events.push(event) };
global.window = { loadCardHelpers: async () => ({
  showEnterCodeDialog: async () => entered, showAlertDialog: async () => {},
}) };
const { code } = esbuild.transformSync(fs.readFileSync(process.argv[1], 'utf8'), { loader: 'ts', format: 'cjs' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === './browser_id') return { BrowserID: () => 'tablet' };
  if (name === './hass') return { hass: async () => { throw Error('frontend lock must not call backend'); } };
  if (name === './templates') return {};
  if (name === './common/parse-duration') return { parseDuration: value => value };
  throw Error(name);
}, mod, mod.exports);
(async () => {
  const user = { name: 'Guest', is_admin: false };
  const config = { locks: [ { active: false, users: ['Guest'] }, { code: '1234', retry_action: {
    action: 'perform-action', data: { attempt: '$uix.retry' } } } ] };
  const state = await mod.exports.getLockAccessState(config, user);
  assert.equal(state.requiresUnlock, true);
  const retryState = mod.exports.createLockRetryState();
  assert.equal(await mod.exports.requestLockAccess({ config, user, anchor, retryState }), false);
  assert.equal(events[0].detail.config.tap_action.data.attempt, 1);
  entered = '1234';
  assert.equal(await mod.exports.requestLockAccess({ config, user, anchor, retryState }), true);
  assert.equal(retryState.retryCount, 0);
  assert.equal((await mod.exports.getLockAccessState({ locks: [{ users: ['Other'] }], permissive: true }, user)).blocked, false);
  assert.equal((await mod.exports.getLockAccessState({ locks: [], secure_locks: 'named' }, user)).invalid, true);
  assert.equal((await mod.exports.getLockAccessState({ backend_locks: 'named' }, { is_admin: true })).invalid, true);
  assert.equal((await mod.exports.getLockAccessState({ backend_locks: 'named', permissive: true }, user)).invalid, true);
  assert.equal((await mod.exports.getLockAccessState({}, { is_admin: true })).blocked, false);
  assert.equal((await mod.exports.getLockAccessState({}, user)).blocked, true);
  assert.equal((await mod.exports.getLockAccessState({ permissive: true }, user)).blocked, false);
  for (const field of ['code', 'pin']) {
    for (const is_admin of [true, false]) {
      const bad = { locks: [{ admins: true, [field]: null }], permissive: true };
      assert.equal((await mod.exports.getLockAccessState(bad, { is_admin })).invalid, true);
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
""", str(LOCK_ACCESS_TS)], cwd=REPO_ROOT, check=True,
    )

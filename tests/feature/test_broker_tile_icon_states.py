"""Regression coverage for Broker tile-icon state subscriptions."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


def test_tile_icon_state_subscription_handles_reparenting_and_cleanup():
    subprocess.run(["node", "-e", r"""
const assert = require('assert');
const fs = require('fs');
const esbuild = require('esbuild');
const source = fs.readFileSync(process.argv[1], 'utf8');
const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });
class ContextEvent {
  constructor(context, target, callback, subscribe) {
    Object.assign(this, { context, target, callback, subscribe });
  }
}
const moduleObject = { exports: {} };
new Function('require', 'module', 'exports', code)(name => {
  if (name === '@lit/context') return { ContextEvent, createContext: key => key };
  if (name === '../helpers/dom/ha-tile-icon') return { updateHaTileIcon: (icon, config, hass) => {
    icon.updates++; icon.stateIcon.stateObj = hass.states[config.entity];
  } };
  throw new Error(name);
}, moduleObject, moduleObject.exports);
const icon = { dispatchEvent(event) { this.request = event; } };
const received = [];
const stop = moduleObject.exports.subscribeTileIconStates(icon, states => received.push(states));
assert.equal(icon.request.context, 'states');
assert.equal(icon.request.target, icon);
assert.equal(icon.request.subscribe, true);
const first = { 'light.kitchen': { state: 'on' } };
const second = { 'light.kitchen': { state: 'off' } };
let firstStopped = 0;
let secondStopped = 0;
const stopFirst = () => firstStopped++;
const stopSecond = () => secondStopped++;
icon.request.callback(first, stopFirst);
icon.request.callback(second, stopSecond);
assert.deepEqual(received, [first, second]);
assert.equal(firstStopped, 1, 'switching providers releases the old subscription');
stop();
assert.equal(secondStopped, 1, 'removing the icon releases its subscription');
let lateStopped = 0;
icon.request.callback(first, () => lateStopped++);
assert.equal(lateStopped, 1, 'a delayed provider cannot revive a removed subscription');
assert.equal(received.length, 2);

// An unrelated entity or duplicate hass/context notification does not redraw
// the icon, while a change or removal of its entity does.
const stateIcon = { stateObj: first['light.kitchen'] };
const tile = { stateIcon, updates: 0, querySelector: () => stateIcon };
const config = { entity: 'light.kitchen' };
const refresh = moduleObject.exports.refreshBrokerTileIconState;
refresh(tile, config, { ...first, 'light.hall': { state: 'on' } });
assert.equal(tile.updates, 0);
refresh(tile, config, second);
refresh(tile, config, second);
assert.equal(tile.updates, 1);
assert.equal(stateIcon.stateObj.state, 'off');
refresh(tile, config, {});
assert.equal(tile.updates, 2);
assert.equal(stateIcon.stateObj, undefined);
""", str(ROOT / "src/broker/tile-icon-states.ts")], cwd=ROOT, check=True)


def test_tile_icon_clears_active_color_when_state_changes():
    subprocess.run(["node", "-e", r"""
const assert = require('assert');
const esbuild = require('esbuild');
const result = esbuild.buildSync({ entryPoints: [process.argv[1]], bundle: true,
  platform: 'node', format: 'cjs', write: false });
const moduleObject = { exports: {} };
new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, moduleObject, moduleObject.exports);
const values = new Map();
let stateIcon = null;
global.document = { createElement() { return { setAttribute() {} }; } };
const tile = {
  style: { setProperty: (key, value) => values.set(key, value), removeProperty: key => values.delete(key) },
  querySelector: () => stateIcon,
  appendChild: child => { stateIcon = child; },
};
const config = { entity: 'light.kitchen', color: 'red' };
const update = state => moduleObject.exports.updateHaTileIcon(tile, config, {
  states: state ? { 'light.kitchen': { entity_id: 'light.kitchen', state, attributes: {} } } : {},
});
update('on');
assert.equal(values.get('--tile-icon-color'), 'var(--red-color)');
update('off');
assert.equal(values.has('--tile-icon-color'), false, 'inactive entities must not retain the active color');
update('on');
update('unavailable');
assert.equal(values.has('--tile-icon-color'), false, 'unavailable entities must not retain the active color');
update('on');
update(null);
assert.equal(values.has('--tile-icon-color'), false, 'removed entities must not retain the active color');
""", str(ROOT / "src/helpers/dom/ha-tile-icon.ts")], cwd=ROOT, check=True)

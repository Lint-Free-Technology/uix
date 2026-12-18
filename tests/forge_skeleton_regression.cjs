const assert = require("node:assert/strict");
const fs = require("node:fs");
const esbuild = require("esbuild");

// Exercise the real Forge controller and getters with a small Lit host; the
// overlay listener records loading sources just as Home Assistant's does.
class Host extends EventTarget {
  constructor() { super(); this.controllers = []; }
  addController(controller) { this.controllers.push(controller); }
  requestUpdate() {}
}
class Builder {
  constructor() { this.config = {}; }
}
let skeletonAvailable = true;
global.window = { addEventListener() {} };
global.customElements = { get: () => skeletonAvailable, define() {} };
const source = fs.readFileSync("src/forge/uix-forge.ts", "utf8");
const { code } = esbuild.transformSync(source, { loader: "ts", format: "cjs", target: "es2020" });
const moduleObj = { exports: {} };
function mockRequire(name) {
  if (name === "lit") return { LitElement: Host, html: (strings, ...values) => ({ strings, values }), nothing: null };
  if (name === "lit/decorators.js") return { property: () => () => {}, state: () => () => {} };
  if (name === "./uix-forge-types") return {
    UIX_FORGE_TYPE: "uix-forge", UixForgeConfigBuilder: Builder,
    UIX_FORGE_ALLOWED_CONFIG_KEYS: ["type", "forge", "element"],
    UIX_FORGE_DEFAULT_GRID_OPTIONS: { rows: 2, columns: 6 },
  };
  if (name === "../helpers/hass") return {};
  if (name === "../helpers/templates") return {};
  if (name === "../helpers/apply_uix") return {};
  if (name === "./molds/uix-mold") return {};
  if (name === "./sparks/uix-spark-controller") return { UixForgeSparkController: class {} };
  throw new Error(`Unexpected import ${name}`);
}
new Function("require", "module", "exports", code)(mockRequire, moduleObj, moduleObj.exports);
const { UixForge } = moduleObj.exports;

function makeForge(type = "card") {
  const forge = new UixForge();
  forge._mold = { type, hidden: () => false, isPreview: () => false, getGridOptions: () => ({ rows: 3, columns: 12 }), hasStyle: () => false };
  forge.templatesReady = false;
  forge._forgeConfig.config = {};
  return forge;
}

for (const type of ["card", "badge", "badge_as_card", "row_as_card", "card_as_badge", "row_as_badge"]) {
  const forge = makeForge(type);
  assert.equal(forge.isSkeletonLoading, true, `${type} starts loading`);
  assert.equal(forge.hidden, false, `${type} is visible while loading`);
  forge.forgedElement = { hidden: false };
  assert.equal(forge.isSkeletonLoading, true, `${type} refresh remains loading`);
  assert.ok(forge.render().values.includes(forge.forgedElement), `${type} retains existing element`);
  forge.forgedElement.hidden = true;
  assert.equal(forge.isSkeletonLoading, false, `${type} respects wrapped visibility`);
}
const row = makeForge("row");
assert.equal(row.isSkeletonLoading, false);
assert.equal(row.hidden, true);
const forge = makeForge();
forge._forgeConfig.config.hidden = true;
assert.equal(forge.isSkeletonLoading, false);
forge._forgeConfig.config.hidden = "{{ unresolved }}";
assert.equal(forge.isSkeletonLoading, false);
forge._forgeConfig.config.hidden = false;
assert.equal(forge.isSkeletonLoading, true);
skeletonAvailable = false;
assert.equal(forge.isSkeletonLoading, false);
skeletonAvailable = true;
forge._initializationFailed = true;
assert.equal(forge.isSkeletonLoading, false);
forge._initializationFailed = false;

const controller = forge.controllers[0];
const seen = [];
let releases = 0;
forge.addEventListener("skeleton-loading", (event) => {
  seen.push({ loading: event.detail.loading, bubbles: event.bubbles, composed: event.composed });
  if (event.detail.loading) event.detail.release = () => releases++;
});
controller.hostUpdated();
controller.hostUpdated();
assert.deepEqual(seen, [{ loading: true, bubbles: true, composed: true }]);
controller.hostDisconnected();
assert.equal(releases, 1, "disconnect releases the original overlay");
controller.hostConnected();
assert.equal(seen.length, 2, "reconnect announces to the new overlay");
forge.templatesReady = true;
controller.hostUpdated();
assert.deepEqual(seen[seen.length - 1], { loading: false, bubbles: true, composed: true });
controller.hostDisconnected();
assert.equal(releases, 1, "completed loads do not release twice");

const grid = makeForge();
grid._forgeConfig.config.grid_options = { rows: "{{ waiting }}", columns: 9, min_rows: "2" };
assert.deepEqual(grid.getGridOptions(), { rows: 2, columns: 9, min_rows: 2 });
grid._forgeConfig.config.grid_options = { rows: "3", columns: "full" };
assert.deepEqual(grid.getGridOptions(), { rows: 3, columns: "full" });
grid._forgeConfig.config.grid_options = '{"rows":4,"columns":12}';
assert.deepEqual(grid.getGridOptions(), { rows: 4, columns: 12 });
grid._forgeConfig.config.grid_options = "{{ unresolved }}";
assert.deepEqual(grid.getGridOptions(), { rows: 2, columns: 6 });

for (const failure of ["foundry", "layered"]) {
  const failing = makeForge();
  failing.config = {};
  failing.forgedElement = { hidden: false };
  failing.templatesReady = true;
  const loadingEvents = [];
  let visibilityUpdates = 0;
  failing._mold.refresh = (path) => {
    assert.deepEqual(path, ["hidden"]);
    visibilityUpdates++;
  };
  failing.addEventListener("skeleton-loading", (event) => loadingEvents.push(event.detail.loading));
  failing.invalidateTemplates = () => {
    failing.templatesReady = false;
    failing.controllers[0].hostUpdated();
    return 1;
  };
  failing._resolveFoundry = () => {
    if (failure === "foundry") throw new Error("invalid foundry");
    return { forge: {}, element: {} };
  };
  failing._setResolvedLayeredState = () => { throw new Error("invalid layered config"); };
  assert.throws(() => failing.refreshForgeTemplates(), /invalid/);
  assert.equal(failing._initializationFailed, true, `${failure} marks failure`);
  assert.equal(failing._refreshForgeTemplatesInFlight, false, `${failure} cancels refresh`);
  assert.equal(failing.hidden, true, `${failure} updates visibility`);
  assert.equal(visibilityUpdates, 1, `${failure} notifies parent`);
  failing.controllers[0].hostUpdated();
  assert.deepEqual(loadingEvents, [true, false], `${failure} ends overlay loading`);
}

for (const failure of ["foundry", "config"]) {
  const failing = makeForge();
  failing.forgedElement = { hidden: false };
  failing.templatesReady = true;
  const loadingEvents = [];
  let visibilityUpdates = 0;
  failing._mold.refresh = () => visibilityUpdates++;
  failing.addEventListener("skeleton-loading", (event) => loadingEvents.push(event.detail.loading));
  failing.invalidateTemplates = () => {
    failing.templatesReady = false;
    failing.controllers[0].hostUpdated();
  };
  failing._resolveFoundry = () => {
    if (failure === "foundry") throw new Error("invalid foundry");
    return { forge: { mold: "card" } };
  };
  failing._applyResolvedConfig = () => { throw new Error("invalid config"); };
  assert.throws(() => failing.setConfig({ type: "custom:uix-forge", forge: { mold: "card" } }), /invalid/);
  assert.equal(failing._initializationFailed, true, `${failure} marks reconfiguration failure`);
  assert.equal(failing.hidden, true, `${failure} hides failed reconfiguration`);
  assert.equal(visibilityUpdates, 1, `${failure} notifies parent`);
  failing.controllers[0].hostUpdated();
  assert.deepEqual(loadingEvents, [true, false], `${failure} releases overlay after reconfiguration`);
}

{
  const failing = makeForge();
  failing.config = { foundry: "shared" };
  failing._mold = undefined;
  failing._resolveFoundry = () => ({ forge: { mold: "card" } });
  let visibilityUpdates = 0;
  failing._applyResolvedConfig = () => {
    failing._mold = { refresh: () => visibilityUpdates++ };
    throw new Error("invalid deferred config");
  };
  const previousError = console.error;
  console.error = () => {};
  try { failing._onFoundryUpdate(); } finally { console.error = previousError; }
  assert.equal(failing._initializationFailed, true, "deferred configuration failure is marked");
  assert.equal(visibilityUpdates, 1, "deferred failure notifies parent");
}

// A wrapper can rebuild after the Spark selector's retry window has ended.
// Its update should retry Sparks without reacting to unrelated events or stale wrappers.
for (const type of ["card", "badge"]) {
  class Wrapper extends EventTarget {
    constructor(name) { super(); this.localName = name; this.listeners = []; }
    addEventListener(type, listener, capture) {
      this.listeners.push([type, capture === true || capture?.capture === true]);
      super.addEventListener(type, listener, capture);
    }
    load() {}
  }
  const wrapper = new Wrapper(type === "card" ? "hui-card" : "hui-badge");
  global.document = { createElement: () => wrapper };
  const forged = makeForge(type);
  forged.isConnected = true;
  forged.templatesReady = true;
  forged._mold.isCard = () => type === "card";
  forged._mold.isBadge = () => type === "badge";
  forged._mold.isPreview = () => false;
  forged._builtInBlankBadgeConfig = () => ({});
  let retries = 0;
  forged._sparkController.updated = () => retries++;
  forged._sparkController.transformConfig = (config) => config;
  forged.forgeElement();
  assert.deepEqual(wrapper.listeners, [["card-updated", true], ["badge-updated", true]], `${type} listens during capture`);
  wrapper.dispatchEvent(new Event(type === "card" ? "card-updated" : "badge-updated"));
  assert.equal(retries, 1, `${type} wrapper rebuild retries Spark targets`);
  forged._onForgedWrapperUpdated({ currentTarget: wrapper, composedPath: () => [{ localName: "hui-card" }] });
  assert.equal(retries, 2, `${type} retries for nested card rebuilds`);
  forged._onForgedWrapperUpdated({ currentTarget: wrapper, composedPath: () => [{ localName: "some-other-element" }] });
  assert.equal(retries, 2, `${type} ignores unrelated update events`);
  forged.templatesReady = false;
  wrapper.dispatchEvent(new Event("card-updated"));
  assert.equal(retries, 2, `${type} does not retry while Forge templates are pending`);
  forged.templatesReady = true;
  forged.forgedElement = {};
  wrapper.dispatchEvent(new Event("card-updated"));
  assert.equal(retries, 2, `${type} ignores a stale wrapper`);
}

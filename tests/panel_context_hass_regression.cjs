const assert = require("assert");
const fs = require("fs");
const esbuild = require("esbuild");

function load(path, imports) {
  const { code } = esbuild.transformSync(fs.readFileSync(path, "utf8"), { loader: "ts", format: "cjs" });
  const module = { exports: {} };
  new Function("require", "module", "exports", code)((name) => {
    if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}

const listeners = {};
const events = [];
let subscriber;
const localize = (key) => ({ "panel.Music": "Music localized", "panel.states": "Dashboard" }[key]);
const root = { hass: { connection: {}, themes: { theme: "Light" }, localize },
  provideHass(element) { subscriber = element; element.hass = this.hass; } };
let panel = {
  panel: { component_name: "app", title: "Music" },
  route: { prefix: "/music", path: "" },
};
let nextPanel;
global.window = { location: { pathname: "/music", hash: "#details" }, setTimeout,
  addEventListener(name, callback) { listeners[name] = callback; }, dispatchEvent() {} };
window.self = window.parent = window;
global.location = window.location;
global.history = { pushState() {}, replaceState() {} };
global.document = { querySelector: () => root, dispatchEvent: (event) => events.push(event) };
global.customElements = { whenDefined: async () => {}, get: (name) => name === "home-assistant" };
global.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail; } };
const hassHelpers = load("src/helpers/hass.ts", {
  "@watchable/unpromise": { Unpromise: Promise }, "./selecttree": {},
});
const context = load("src/helpers/panel.ts", {
  "./hass": hassHelpers, "./selecttree": { selectTree: async () => {
    if (nextPanel) { const pending = nextPanel; nextPanel = undefined; return pending; }
    return panel;
  } },
});
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function main() {
  listeners["uix-bootstrap"]({ stopPropagation() {} });
  const initial = await context.getPanelState();
  await flush();
  assert(subscriber);
  assert.strictEqual(panel.hass, undefined);
  assert.strictEqual(initial.panel.panelTitle, "Music localized");
  assert.strictEqual(initial.panel.globalTheme, "Light");
  assert.strictEqual(initial.hash, "details");
  assert.strictEqual(initial.panel.fullUrlPath, "music");

  root.hass = { ...root.hass, themes: { theme: "Dark" } };
  subscriber.hass = root.hass;
  await flush();
  assert.strictEqual(context.getKnownPanelState().panel.globalTheme, "Dark");
  assert.strictEqual(events.length, 1);
  assert.deepStrictEqual(events[0].detail, { variablesChanged: true });
  root.hass = { ...root.hass, states: { "light.test": {} } };
  subscriber.hass = root.hass;
  await flush();
  assert.strictEqual(events.length, 1, "entity changes should not refresh panel context");

  root.hass = { ...root.hass, localize: () => "Musique" };
  subscriber.hass = root.hass;
  await flush();
  assert.strictEqual(context.getKnownPanelState().panel.panelTitle, "Musique");
  assert.strictEqual(events.length, 2);

  panel = { panel: { component_name: "lovelace", title: "Home", url_path: "lovelace" },
    route: { prefix: "/lovelace", path: "kitchen" }, hass: { themes: { theme: "Wrong" } },
    shadowRoot: { querySelector: () => ({ _curView: 0, narrow: false,
      config: { views: [{ title: "Kitchen", path: "kitchen", theme: "View theme" }] } }) } };
  window.location.pathname = "/lovelace/kitchen";
  listeners["location-changed"]();
  await flush();
  const dashboard = context.getKnownPanelState().panel;
  assert.strictEqual(dashboard.panelTitle, "Musique");
  assert.strictEqual(dashboard.viewTitle, "Kitchen");
  assert.strictEqual(dashboard.theme, "View theme");
  assert.strictEqual(dashboard.globalTheme, "Dark");
  assert.strictEqual(dashboard.fullUrlPath, "lovelace/kitchen");

  let resolveOld;
  nextPanel = new Promise((resolve) => { resolveOld = resolve; });
  listeners["location-changed"]();
  panel = { panel: { component_name: "app", title: "New", icon: "new" }, route: { prefix: "/new", path: "" } };
  window.location.pathname = "/new";
  listeners["location-changed"]();
  await flush();
  resolveOld({ panel: { component_name: "app", title: "Old", icon: "old" }, route: { prefix: "/new", path: "" } });
  await flush();
  assert.strictEqual(context.getKnownPanelState().panel.panelUrlPath, "new");
  assert.strictEqual(context.getKnownPanelState().panel.panelComponentName, "app");
  assert.strictEqual(context.getKnownPanelState().panel.panelIcon, "new");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

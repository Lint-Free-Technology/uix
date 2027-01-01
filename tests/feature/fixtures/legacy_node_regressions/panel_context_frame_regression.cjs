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
const initialHass = { connection: {}, themes: { theme: "Light" }, localize: () => "Music" };
const options = { roots: ["test-panel"], themeTypes: ["test-panel"], hass: initialHass };
const panel = { panel: { component_name: "custom", title: "Music" }, route: { prefix: "/music", path: "" }, hass: initialHass };
global.window = { uixFrameOptions: options, location: { pathname: "/music", hash: "" }, setTimeout,
  addEventListener(name, callback) { (listeners[name] = listeners[name] || []).push(callback); },
  dispatchEvent(event) { for (const callback of listeners[event.type] || []) callback(event); } };
window.self = window.parent = window;
global.location = window.location;
global.history = { pushState() {}, replaceState() {} };
global.document = { querySelector: () => panel, dispatchEvent: (event) => events.push(event) };
global.customElements = { whenDefined: async () => {}, get: () => true };
global.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail; } };
const hassHelpers = load("src/helpers/hass.ts", { "@watchable/unpromise": { Unpromise: Promise }, "./selecttree": {} });
const context = load("src/helpers/panel.ts", { "./hass": hassHelpers, "./selecttree": { selectTree: async () => panel } });
const frameApi = load("src/frame/frame-api.ts", { "../../package.json": { version: "test" } });
const iframe = { contentWindow: window };
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function main() {
  window.dispatchEvent({ type: "uix-bootstrap", stopPropagation() {} });
  const initial = await context.getPanelState();
  assert.strictEqual(initial.panel.globalTheme, "Light");
  assert.strictEqual(initial.panel.panelTitle, "Music");

  const dark = { ...initialHass, themes: { theme: "Dark" } };
  frameApi.updateFrameRuntimeHass(iframe, options, dark);
  await flush();
  assert.strictEqual(panel.hass, initialHass, "frame root state remains unchanged");
  assert.strictEqual(context.getKnownPanelState().panel.globalTheme, "Dark");
  assert.strictEqual(events.length, 1);

  const french = { ...dark, localize: () => "Musique" };
  frameApi.updateFrameRuntimeHass(iframe, options, french);
  await flush();
  assert.strictEqual(context.getKnownPanelState().panel.panelTitle, "Musique");
  assert.strictEqual(events.length, 2);
  frameApi.updateFrameRuntimeHass(iframe, options, { ...french, states: {} });
  await flush();
  assert.strictEqual(events.length, 2, "entity updates must not refresh context");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

const assert = require("assert");
const fs = require("fs");
const esbuild = require("esbuild");

function load(path, imports) {
  const { code } = esbuild.transformSync(fs.readFileSync(path, "utf8"), {
    loader: "ts", format: "cjs", tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  });
  const module = { exports: {} };
  new Function("require", "module", "exports", code)((name) => {
    if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}

let subscriber;
const root = { provideHass: (element) => { subscriber = element; element.hass = root.hass; } };
global.window = { uixCoordinator: { styleFramePanels: true }, setTimeout };
window.self = window.parent = window;
global.document = { querySelector: () => root };
global.customElements = { whenDefined: async () => {}, get: (name) => name === "home-assistant" };
const hassHelpers = load("src/helpers/hass.ts", {
  "@watchable/unpromise": { Unpromise: Promise }, "./selecttree": {},
});
const frameApi = load("src/frame/frame-api.ts", { "../../package.json": { version: "test" } });
let AppPanel;
load("src/patch/ha-panel-app.ts", {
  "../helpers/patch_function": { patch_element: () => (target) => { AppPanel = target; } },
  "../helpers/apply_uix": { ModdedElement: class {}, apply_uix: () => {} },
  "../frame/frame-api": frameApi,
  "../helpers/selecttree": {},
  "../helpers/hass": hassHelpers,
});

async function main() {
  const scripts = [];
  const events = [];
  const doc = { readyState: "complete", location: { href: "https://example.test/app" },
    getElementById: () => null, createElement: () => ({}), head: { appendChild: (script) => scripts.push(script) } };
  const frameWindow = { document: doc, dispatchEvent: (event) => events.push(event.type) };
  const iframe = { contentDocument: doc, contentWindow: frameWindow, addEventListener: () => {} };
  const panel = new AppPanel();
  panel.shadowRoot = { querySelector: () => iframe };
  panel.panel = { config: { addon: "core_test" } };
  panel.updated(() => {}, new Map());
  await new Promise((resolve) => setImmediate(resolve));
  assert.strictEqual(panel.hass, undefined);
  assert(subscriber);
  assert.strictEqual(scripts.length, 0, "frame must wait for valid hass");
  subscriber.hass = { themes: {} };
  assert.strictEqual(scripts.length, 0, "frame must wait for a connection");

  const first = { connection: {}, themes: { theme: "One" } };
  root.hass = first;
  subscriber.hass = first;
  assert.strictEqual(scripts.length, 1);
  assert.strictEqual(frameWindow.uixFrameOptions.hass, first);
  const second = { connection: first.connection, themes: { theme: "Two" } };
  subscriber.hass = second;
  assert.strictEqual(frameWindow.uixFrameOptions.hass, second);
  assert.deepStrictEqual(events, ["uix-frame-hass-update", "uix-frame-context-update"]);
  assert.strictEqual(scripts.length, 1);

  panel.disconnectedCallback(() => {});
  subscriber.hass = { connection: first.connection, themes: { theme: "Three" } };
  assert.strictEqual(frameWindow.uixFrameOptions.hass, second);
  panel.updated(() => {}, new Map());
  assert.strictEqual(frameWindow.uixFrameOptions.hass.themes.theme, "Three");
  assert.strictEqual(scripts.length, 1);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

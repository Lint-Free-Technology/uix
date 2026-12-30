const assert = require("assert");
const fs = require("fs");
const esbuild = require("esbuild");

function load(path, imports) {
  const source = fs.readFileSync(path, "utf8");
  const { code } = esbuild.transformSync(source, {
    loader: "ts", format: "cjs", tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  });
  const module = { exports: {} };
  new Function("require", "module", "exports", code)((name) => {
    if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}

class Element {
  constructor() { this.children = []; this.listeners = {}; this.isConnected = true; }
  appendChild(child) { child.parent = this; this.children.push(child); }
  remove() { this.parent.children = this.parent.children.filter((child) => child !== this); }
  querySelector(selector) {
    for (const child of this.children) {
      if (`#${child.id}` === selector) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  dispatchEvent(event) { this.events = [...(this.events || []), event]; }
  actionError() { this.result = "error"; }
  actionSuccess() { this.result = "success"; }
}

const calls = [];
let failure;
const root = { hass: { user: { is_admin: true }, connection: {
  sendMessagePromise: async ({ type }) => {
    calls.push(type);
    if (failure) throw new Error("Connection failed");
    return { errors: [] };
  },
} } };
global.window = { self: {}, parent: {}, setTimeout };
global.window.self = global.window.parent;
global.document = { querySelector: () => root, createElement: () => new Element() };
global.customElements = { whenDefined: async () => {}, get: (name) => name === "home-assistant" };
global.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail; } };
const helpers = load("src/helpers/hass.ts", {
  "@watchable/unpromise": { Unpromise: Promise }, "./selecttree": {},
});
let Patch;
load("src/patch/tools-yaml-config.ts", {
  "../helpers/patch_function": { patch_element: () => (target) => { Patch = target; } },
  "../helpers/apply_uix": { ModdedElement: Element },
  "../helpers/hass": helpers,
});

async function main() {
  const panel = new Patch();
  const card = new Element();
  panel.shadowRoot = new Element();
  panel.shadowRoot.appendChild(card);
  panel.shadowRoot.querySelectorAll = () => [new Element(), card];
  panel._uixEnsureReloadBtn();
  await new Promise((resolve) => setImmediate(resolve));
  assert.strictEqual(panel.hass, undefined);
  for (const [id, types] of [
    ["foundries", ["uix/reload_foundry_files", "uix/check_foundry_files"]],
    ["broker", ["uix/reload_broker_files", "uix/check_broker_files"]],
    ["locks", ["uix/reload_lock_files", "uix/check_lock_files"]],
  ]) {
    const button = card.querySelector(`#uix-reload-${id}-btn`);
    assert(button, `${id} button missing`);
    await button.listeners.click();
    assert.deepStrictEqual(calls.splice(0), types);
    assert.strictEqual(button.result, "success");
  }
  failure = true;
  const button = card.querySelector("#uix-reload-foundries-btn");
  await button.listeners.click();
  assert.strictEqual(button.result, "error");
  assert.match(button.events[0].detail.message, /Connection failed/);
  root.hass.user.is_admin = false;
  panel._uixEnsureReloadBtn();
  await new Promise((resolve) => setImmediate(resolve));
  assert.strictEqual(card.querySelector("#uix-reload-locks-btn"), null);
  root.hass.user.is_admin = true;
  panel._uixEnsureReloadBtn();
  panel.isConnected = false;
  await new Promise((resolve) => setImmediate(resolve));
  assert.strictEqual(card.querySelector("#uix-reload-locks-btn"), null);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

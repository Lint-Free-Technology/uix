const assert = require("node:assert/strict");
const fs = require("node:fs");
const esbuild = require("esbuild");

class Host extends EventTarget {
  constructor() { super(); this.isConnected = true; }
}
global.MutationObserver = class { observe() {} disconnect() {} };
global.window = { addEventListener() {}, dispatchEvent() {} };
global.document = { addEventListener() {}, removeEventListener() {} };
global.customElements = { get: () => true, whenDefined: async () => {}, define() {} };
const source = fs.readFileSync("src/uix.ts", "utf8");
const { code } = esbuild.transformSync(source, { loader: "ts", format: "cjs", target: "es2020" });
const moduleObj = { exports: {} };
function mockRequire(name) {
  if (name === "lit") return { LitElement: Host, html: () => {} };
  if (name === "lit/decorators.js") return { property: () => () => {} };
  if (name === "../package.json") return { default: { version: "test" } };
  if (name === "./helpers/templates") return { hasTemplate: () => false, unbind_template: async () => {} };
  if (name === "./helpers/themes") return {};
  if (name === "./helpers/theme_utils") return {};
  if (name === "./helpers/selecttree") return {};
  if (name === "./helpers/apply_uix") return { buildMacros: () => "", buildBillets: () => "" };
  if (name === "./helpers/dict_functions") return {};
  if (name === "./helpers/frontend_themes") return {};
  if (name === "./helpers/hass") return { isFramePanel: () => false };
  if (name === "./context/uix-context") return {};
  throw new Error(`Unexpected import ${name}`);
}
new Function("require", "module", "exports", code)(mockRequire, moduleObj, moduleObj.exports);

(async () => {
  const root = new EventTarget();
  const uix = new moduleObj.exports.Uix();
  uix.parentNode = root;
  uix._fixed_styles = { "late-card $ .target": "color: red" };
  let attempts = 0;
  uix._style_child = async () => { attempts++; return []; };
  await uix._connect();
  assert.equal(attempts, 1, "initial selector attempt");

  function dispatch(type, source) {
    const event = new Event(type);
    event.composedPath = () => [{ localName: source }];
    root.dispatchEvent(event);
  }
  dispatch("card-updated", "hui-card");
  assert.equal(attempts, 2, "nested card rebuild retries the selector");
  dispatch("badge-updated", "hui-badge");
  assert.equal(attempts, 3, "nested badge rebuild retries the selector");
  dispatch("card-updated", "other-element");
  assert.equal(attempts, 3, "unrelated update is ignored");
  await uix._disconnect();
  dispatch("card-updated", "hui-card");
  assert.equal(attempts, 3, "listener removed on disconnect");
})().catch((error) => { console.error(error); process.exitCode = 1; });

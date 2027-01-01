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
  class RecordingRoot extends EventTarget {
    constructor() { super(); this.added = []; this.removed = []; }
    addEventListener(type, listener, capture) {
      this.added.push([type, capture === true || capture?.capture === true]);
      super.addEventListener(type, listener, capture);
    }
    removeEventListener(type, listener, capture) {
      this.removed.push([type, capture === true || capture?.capture === true]);
      super.removeEventListener(type, listener, capture);
    }
  }
  const root = new RecordingRoot();
  const uix = new moduleObj.exports.Uix();
  uix.parentNode = root;
  uix._fixed_styles = { "late-card $ .target": "color: red" };
  let attempts = 0;
  uix._style_child = async () => { attempts++; return []; };
  await uix._connect();
  assert.equal(attempts, 1, "initial selector attempt");
  assert.deepEqual(root.added, [["card-updated", true], ["badge-updated", true]], "wrapper updates use capture");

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
  assert.ok(root.removed.some(([type, capture]) => type === "card-updated" && capture === true), "card listener is removed with capture");
  assert.ok(root.removed.some(([type, capture]) => type === "badge-updated" && capture === true), "badge listener is removed with capture");

  const detached = new moduleObj.exports.Uix();
  detached.parentNode = new EventTarget();
  detached._fixed_styles = { "late-card $ .target": "color: red" };
  detached._style_child = async () => [];
  let releaseOldChild;
  detached.uix_children = { old: new Promise((resolve) => { releaseOldChild = resolve; }) };
  const pending = detached._connect();
  detached.isConnected = false;
  await detached._disconnect();
  releaseOldChild([]);
  await pending;
  assert.equal(detached._wrapperUpdateRoot, undefined, "a pending pass must not attach listeners after disconnect");

  const reconnected = new moduleObj.exports.Uix();
  reconnected.parentNode = new EventTarget();
  reconnected._fixed_styles = { "late-card $ .target": "color: red" };
  reconnected._style_child = async () => [];
  let releaseStaleChild;
  reconnected.uix_children = { old: new Promise((resolve) => { releaseStaleChild = resolve; }) };
  const stalePass = reconnected._connect();
  reconnected.isConnected = false;
  await reconnected._disconnect();
  reconnected.isConnected = true;
  const newRoot = new EventTarget();
  reconnected.parentNode = newRoot;
  reconnected.uix_children = {};
  await reconnected._connect();
  releaseStaleChild([]);
  await stalePass;
  assert.equal(reconnected._wrapperUpdateRoot, newRoot, "a stale pass must not replace the reconnect listener");
})().catch((error) => { console.error(error); process.exitCode = 1; });

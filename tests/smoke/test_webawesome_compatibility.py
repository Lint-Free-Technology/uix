from __future__ import annotations

import subprocess
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_bundled_webawesome_stylesheet_patch_load_orders() -> None:
    subprocess.run(
        [
            "node",
            "--input-type=module",
            "-e",
            r"""
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import { rolldown } from "rolldown";
import configs from "./rolldown.config.mjs";
import webAwesomeCompatibility from "./build/webawesome-compatibility.mjs";

const require = createRequire(import.meta.url);
const input = require.resolve(
  "@home-assistant/webawesome/dist/utilities/polyfills/stateset.js"
);
const stateSetSource = readFileSync(input, "utf8");

async function bundle(plugins = []) {
  const build = await rolldown({ input, plugins, platform: "browser", transform: { target: "es2017" } });
  try {
    const { output } = await build.generate({ format: "iife", name: "states", minify: true });
    return output[0].code;
  } finally {
    await build.close();
  }
}

// The unmodified dependency represents HA's separately bundled copy. Build
// UIX's copy through the actual production plugins, including minification.
const ha = await bundle();
const uix = await bundle(configs[0].plugins);
const panel = await bundle(configs[1].plugins);
const load = (context, code) => vm.runInContext(code, context);

// Keep the compatibility change scoped to Web Awesome's complete, guarded
// CSSOM patch. Its :is() selector is part of that patch, not a general target.
const withUnrelatedIs = `${stateSetSource}\nconst untouchedSelector = ":is(.outside)";`;
const transformed = webAwesomeCompatibility().transform.call(
  { error(message) { throw new Error(message); } }, withUnrelatedIs, input
).code;
assert.doesNotMatch(transformed, /typeof CSSStyleSheet/);
assert.doesNotMatch(transformed, /Object\.defineProperty\(CSSStyleSheet\.prototype/);
assert.match(transformed, /":is\(\.outside\)"/);

function browser(modern = false) {
  const context = vm.createContext({});
  load(context, `
    class CSSStyleSheet {}
    globalThis.CSSStyleSheet = CSSStyleSheet;
  `);
  if (modern) {
    load(context, `
      Object.defineProperties(CSSStyleSheet.prototype, {
        replace: { value() {}, writable: true, configurable: true },
        replaceSync: {
          value(text) { this.received = text; },
          writable: true,
          configurable: true,
        },
      });
    `);
  }
  return context;
}

// Demonstrate the original failure without pretending to emulate all of iOS.
const broken = browser();
load(broken, ha);
assert.throws(() => load(broken, ha), /redefine|configur/i);

for (const patched of [uix, panel]) {
  const legacy = browser();
  load(legacy, patched);
  load(legacy, patched);
  assert.equal(load(legacy, '"replaceSync" in CSSStyleSheet.prototype'), false);

  // UIX first must leave HA free to install its own copy.
  load(legacy, ha);
  const descriptor = Object.getOwnPropertyDescriptor(
    legacy.CSSStyleSheet.prototype, "replaceSync"
  );
  assert.equal(descriptor.configurable, false);
  assert.equal(descriptor.writable, false);

  // HA first has already locked the property: UIX must leave it untouched.
  const haFirst = browser();
  load(haFirst, ha);
  const original = haFirst.CSSStyleSheet.prototype.replaceSync;
  load(haFirst, patched);
  assert.equal(haFirst.CSSStyleSheet.prototype.replaceSync, original);

  // The exported StateSet still supplies its attribute-based fallback.
  const attrs = new Map();
  const states = new haFirst.states.StateSet({
    setAttribute: (name, value) => attrs.set(name, value),
    removeAttribute: (name) => attrs.delete(name),
  });
  states.add("active");
  assert.equal(states.has("active"), true);
  assert.equal(attrs.has("state-active"), true);
  states.delete("active");
  assert.equal(states.has("active"), false);
  assert.equal(attrs.has("state-active"), false);

  const modern = browser(true);
  const nativeReplaceSync = modern.CSSStyleSheet.prototype.replaceSync;
  load(modern, patched);
  const sheet = new modern.CSSStyleSheet();
  sheet.replaceSync(":state(active) { color: red; }");
  assert.equal(sheet.received, ":state(active) { color: red; }");
  assert.equal(modern.CSSStyleSheet.prototype.replaceSync, nativeReplaceSync);
  const patchedDescriptor = Object.getOwnPropertyDescriptor(
    modern.CSSStyleSheet.prototype, "replaceSync"
  );
  assert.equal(patchedDescriptor.configurable, true);
  assert.equal(patchedDescriptor.writable, true);

  for (const order of [[patched, ha], [ha, patched]]) {
    const context = browser(true);
    const nativeReplaceSync = context.CSSStyleSheet.prototype.replaceSync;
    for (const code of order) load(context, code);
    const sheet = new context.CSSStyleSheet();
    sheet.replaceSync(":state(active) { color: red; }");
    assert.equal(sheet.received,
      ":is(:state(active), :--active, [state-active]) { color: red; }");
    const descriptor = Object.getOwnPropertyDescriptor(
      context.CSSStyleSheet.prototype, "replaceSync"
    );
    assert.equal(descriptor.configurable, true);
    assert.equal(descriptor.writable, true);
    assert.notEqual(context.CSSStyleSheet.prototype.replaceSync, nativeReplaceSync);
  }

  // Importing the module without CSSOM must also retain StateSet.
  const noCssom = vm.createContext({});
  load(noCssom, patched);
  assert.equal(typeof noCssom.states.StateSet, "function");
}

// An upstream change must force review of the workaround.
assert.throws(() => webAwesomeCompatibility().transform.call(
  { error(message) { throw new Error(message); } }, "changed source", input
), /review the iOS 15 compatibility patch/);
""",
        ],
        cwd=REPO_ROOT,
        check=True,
    )

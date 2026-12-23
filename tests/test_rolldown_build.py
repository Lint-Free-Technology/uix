from __future__ import annotations

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def run_node(script: str, *args: str) -> None:
    subprocess.run(["node", "--input-type=module", "-e", script, *args], cwd=ROOT, check=True, timeout=40)


def test_bundles_keep_fixed_names_and_es2017_syntax() -> None:
    run_node(
        r"""
import assert from "node:assert/strict";
import { parse } from "acorn";
import { rolldown } from "rolldown";
import configs from "./rolldown.config.mjs";
import testCard from "./tests/test-custom-card/rolldown.config.mjs";

const builds = [...configs, testCard];
assert.deepEqual(builds.map(({ output }) => output.file), [
  "custom_components/uix/uix.js",
  "custom_components/uix/uixFrame.js",
  "custom_components/uix/uixToolsPanel.js",
  "custom_components/uix/uixCustomSidebarPanel.js",
  "tests/test-custom-card/dist/my-awesome-card.js",
]);
for (const { output, ...options } of builds) {
  assert.equal(output.minify, true);
  const bundle = await rolldown(options);
  try {
    const result = await bundle.generate(output);
    assert.equal(result.output.length, 1);
    const chunk = result.output[0];
    assert.equal(chunk.type, "chunk");
    assert.deepEqual(chunk.imports, []);
    assert.deepEqual(chunk.dynamicImports, []);
    parse(chunk.code, { ecmaVersion: 2017, sourceType: "module" });
  } finally {
    await bundle.close();
  }
}

process.env.ROLLDOWN_WATCH = "true";
const watchConfigs = (await import("./rolldown.config.mjs?watch-test")).default;
assert.ok(watchConfigs.every(({ output }) => output.minify === false));
"""
    )


def test_legacy_lit_decorators_and_typescript_imports() -> None:
    run_node(
        r"""
import assert from "node:assert/strict";
import { rolldown } from "rolldown";
import configs from "./rolldown.config.mjs";

globalThis.HTMLElement = class { constructor() { this.isConnected = true; } };
globalThis.customElements = { define() {}, get() {} };
const { output, ...options } = configs[0];
options.input = "tests/fixtures/rolldown/reactive-element.ts";
const bundle = await rolldown(options);
try {
  const result = await bundle.generate({ format: "esm", minify: true });
  const code = result.output[0].code;
  const module = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
  assert.deepEqual(await module.checkReactivity(), {
    initial: { badge: false, tab: "native", ownsBadge: false, ownsHass: false },
    changes: ["_config", "_tab", "badge", "hass"],
  });
} finally {
  await bundle.close();
}
"""
    )


def test_watch_rebuilds_changed_source(tmp_path: Path) -> None:
    run_node(
        r"""
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { watch } from "rolldown";
import { createBuild } from "./build/rolldown-config.mjs";

process.env.ROLLDOWN_WATCH = "true";
const input = path.join(process.argv[1], "input.ts");
const output = path.join(process.argv[1], "output.js");
await writeFile(input, 'export const value: string = "before";');
const config = createBuild(input, output);
assert.equal(config.output.minify, false);
const watcher = watch(config);
let builds = 0;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Watch rebuild timed out")), 30000);
    watcher.on("event", async (event) => {
      try {
        if (event.code === "ERROR") throw event.error;
        if (event.code === "BUNDLE_END") await event.result.close();
        if (event.code !== "END") return;
        builds++;
        if (builds === 1) {
          assert.match(await readFile(output, "utf8"), /before/);
          await writeFile(input, 'export const value: string = "after";');
        } else {
          assert.match(await readFile(output, "utf8"), /after/);
          clearTimeout(timeout);
          resolve();
        }
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
  });
} finally {
  await watcher.close();
}
""",
        str(tmp_path),
    )

const assert = require("assert");
const fs = require("fs");
const esbuild = require("esbuild");

const source = fs.readFileSync("src/patch/ha-card.ts", "utf8");
const { code } = esbuild.transformSync(source, {
  loader: "ts", format: "cjs", tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
});
let HaCardPatch;
const applications = [];
const patchedParents = [];
const moduleObj = { exports: {} };
global.window = { uixCoordinator: { alwaysPatchHaCard: false }, customElements: { get: () => undefined } };
new Function("require", "module", "exports", code)((name) => {
  if (name === "../helpers/patch_function") return {
    patch_element: () => (target) => { HaCardPatch = target; },
    patch_object: (parent) => patchedParents.push(parent),
  };
  if (name === "../helpers/apply_uix") return {
    ModdedElement: class {},
    apply_uix: async (...args) => { applications.push(args); },
  };
  throw new Error(`Unexpected import: ${name}`);
}, moduleObj, moduleObj.exports);

function makeCard(parent, config = { type: "tile", uix: { style: "ha-card {}" } }) {
  const host = { parentElement: parent, config };
  const card = new HaCardPatch();
  card.parentNode = { host };
  return { card, host };
}

async function main() {
  const huiCard = { localName: "hui-card" };
  const skeleton = { localName: "ha-skeleton-overlay", parentElement: huiCard };
  for (const parent of [huiCard, skeleton]) {
    const { card, host } = makeCard(parent);
    const existingUix = [{ type: "card" }];
    host._uix = existingUix;
    await card.firstUpdated(() => {});
    window.uixCoordinator.alwaysPatchHaCard = true;
    card.updated(() => {});
    window.uixCoordinator.alwaysPatchHaCard = false;
    assert.strictEqual(host._uix, existingUix, "the primary card application must remain intact");
  }
  assert.strictEqual(applications.length, 0, "standard cards must not get a second application");
  assert.strictEqual(patchedParents.length, 0);

  // An unrelated wrapper must not be treated as the Home Assistant overlay.
  for (const parent of [
    { localName: "div", parentElement: huiCard },
    { localName: "ha-skeleton-overlay", parentElement: { localName: "div" } },
  ]) {
    const { card, host } = makeCard(parent);
    await card.firstUpdated(() => {});
    assert.strictEqual(applications.at(-1)[0], card);
    assert.strictEqual(patchedParents.at(-1), host);
  }
  assert.strictEqual(applications.length, 2, "custom card layouts must retain the legacy application");

  const { card } = makeCard({ localName: "div" }, undefined);
  card.parentNode.host.config = undefined;
  window.uixCoordinator.alwaysPatchHaCard = true;
  card.updated(() => {});
  assert.strictEqual(applications.at(-1)[3].config.type, "generic-card");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });

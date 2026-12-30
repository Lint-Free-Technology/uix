const assert = require("assert");
const esbuild = require("esbuild");

function loadMold(path, name) {
  const result = esbuild.buildSync({
    entryPoints: [path], bundle: true, platform: "node", format: "cjs", write: false,
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  });
  const moduleObj = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles[0].text)(
    require, moduleObj, moduleObj.exports,
  );
  return moduleObj.exports[name];
}

const molds = [
  ["src/forge/molds/uix-mold-badge.ts", "UixForgeMoldBadge", null],
  ["src/forge/molds/uix-mold-card-as-badge.ts", "UixForgeMoldCardAsBadge", "card-visibility-changed"],
  ["src/forge/molds/uix-mold-row-as-badge.ts", "UixForgeMoldRowAsBadge", "row-visibility-changed"],
];

for (const [path, name, event] of molds) {
  const Mold = loadMold(path, name);
  for (const wrapped of [false, true]) {
    const badge = { localName: "hui-badge", preview: true };
    const parent = wrapped ? { localName: "ha-skeleton-overlay", parentElement: badge } : badge;
    const listeners = new Map();
    const forge = {
      parentElement: parent,
      preview: false,
      addEventListener: (type, callback) => listeners.set(type, callback),
      removeEventListener: (type, callback) => {
        assert.strictEqual(listeners.get(type), callback);
        listeners.delete(type);
      },
    };
    const mold = new Mold(forge);

    assert.strictEqual(mold.isPreview(), true, `${name}: initial preview`);
    mold.connectedCallback();
    assert.strictEqual(forge.preview, true, `${name}: preview on connection`);
    if (event) assert(listeners.has(event), `${name}: visibility listener added`);

    badge.preview = false;
    assert.strictEqual(mold.isPreview(), false, `${name}: updated preview`);
    mold.disconnectedCallback();
    assert.strictEqual(forge.preview, false, `${name}: preview on disconnection`);
    assert.strictEqual(listeners.size, 0, `${name}: visibility listener removed`);

    badge.preview = true;
    mold.connectedCallback();
    assert.strictEqual(forge.preview, true, `${name}: preview on reconnection`);
    mold.disconnectedCallback();
  }
}

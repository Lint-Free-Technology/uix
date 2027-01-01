const assert = require("assert");
const fs = require("fs");
const esbuild = require("esbuild");

const patches = {};
const patchFunctions = {
  patch_element: (name) => (target) => { patches[name] = target; },
  patch_getter: () => {},
  patch_object: (object, patch) => {
    for (const name of Object.getOwnPropertyNames(patch.prototype)) {
      if (name === "constructor") continue;
      const original = object[name];
      object[name] = (...args) => patch.prototype[name].call(object, original?.bind(object), ...args);
    }
  },
};

function load(path, imports) {
  const { code } = esbuild.transformSync(fs.readFileSync(path, "utf8"), {
    loader: "ts", format: "cjs", tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  });
  const moduleObj = { exports: {} };
  new Function("require", "module", "exports", code)((name) => {
    if (name in imports) return imports[name];
    throw new Error(`Unexpected import: ${name}`);
  }, moduleObj, moduleObj.exports);
  return moduleObj.exports;
}

const compat = load("src/patch/editor-uix-compat.ts", { "../helpers/patch_function": patchFunctions });
const imports = {
  lit: { LitElement: class {} },
  "../helpers/patch_function": patchFunctions,
  "./editor-uix-compat": compat,
};
load("src/patch/hui-card-element-editor.ts", imports);
load("src/patch/hui-badge-element-editor.ts", imports);

async function main() {
  for (const name of ["hui-card-element-editor", "hui-badge-element-editor"]) {
    const Patch = patches[name];
    const outer = new Patch();
    const source = {
      type: "tile", name: "Before", uix: { style: "red" }, card_mod: { style: "blue" },
      entities: [
        { entity: "light.a", uix: { style: "a" } },
        { entity: "light.b", card_mod: { style: "b" } },
      ],
    };
    outer.value = structuredClone(source);
    let checked;
    class ElementClass {
      static async getConfigEditor() {
        return {
          assertConfig(config) {
            checked = config;
            assert(!("uix" in config) && !("card_mod" in config));
            assert(config.entities.every((entity) => !("uix" in entity) && !("card_mod" in entity)));
          },
          getSchema() { return { schema: [] }; },
        };
      }
    }
    const wrapped = await outer.getElementClass(async () => ElementClass, "tile");
    const native = await wrapped.getConfigEditor();
    native.assertConfig(outer.value);
    assert.strictEqual(checked.name, "Before");
    assert.deepStrictEqual(native.configToData(outer.value), compat.withoutUix(source));
    assert.deepStrictEqual(outer.value, source, `${name}: source must not be mutated`);

    const changed = { type: "tile", name: "After", entities: [{ entity: "light.b" }, { entity: "light.a" }] };
    let emitted;
    outer._handleUIConfigChanged((ev) => { emitted = ev.detail.config; }, { detail: { config: changed } });
    assert.deepStrictEqual(emitted.uix, source.uix);
    assert.deepStrictEqual(emitted.card_mod, source.card_mod);
    assert.deepStrictEqual(emitted.entities[0].card_mod, source.entities[1].card_mod);
    assert.deepStrictEqual(emitted.entities[1].uix, source.entities[0].uix);
    assert.strictEqual(emitted.name, "After");

    // HA creates form editors after getConfigElement returns undefined.
    const form = { localName: "hui-form-editor", setConfig(config) { this.received = config; } };
    await outer.loadConfigElement(async () => { outer._configElement = form; });
    form.setConfig(source);
    assert(!("uix" in form.received) && !("card_mod" in form.received));
    assert.deepStrictEqual(source.uix, { style: "red" });
  }

  const raw = { type: "custom:card", uix: { style: "x" } };
  const noEditor = class {};
  assert.strictEqual(compat.compatibleElementClass(noEditor), noEditor);
  assert.deepStrictEqual(raw, { type: "custom:card", uix: { style: "x" } });
}

main().catch((error) => { console.error(error); process.exitCode = 1; });

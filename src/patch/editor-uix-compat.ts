import { patch_object } from "../helpers/patch_function";

const patchedEditors = new WeakSet<object>();

/** Give native validation and form data a copy without UIX-owned fields. */
export function withoutUix(config: any): any {
  if (!config || typeof config !== "object" || Array.isArray(config)) return config;
  const { uix, card_mod, ...result } = config;
  if (Array.isArray(config.entities)) {
    result.entities = config.entities.map((entity: any) => {
      if (!entity || typeof entity !== "object" || Array.isArray(entity)) return entity;
      const { uix: entityUix, card_mod: entityCardMod, ...rest } = entity;
      return rest;
    });
  }
  return result;
}

/** Wrap the modern card/badge editor's validation and config-to-data hooks. */
export function compatibleElementClass(elementClass: any): any {
  if (!elementClass?.getConfigEditor) return elementClass;
  return new Proxy(elementClass, {
    get(target, key, receiver) {
      if (key !== "getConfigEditor") return Reflect.get(target, key, receiver);
      return async (...args: any[]) => {
        const editor = await target.getConfigEditor(...args);
        if (!editor) return editor;
        return new Proxy(editor, {
          get(source, property) {
            if (property === "assertConfig" && typeof source.assertConfig === "function") {
              return (config: any, ...rest: any[]) => source.assertConfig(withoutUix(config), ...rest);
            }
            if (property === "configToData") {
              return (config: any) => source.configToData
                ? source.configToData(withoutUix(config))
                : withoutUix(config);
            }
            const value = Reflect.get(source, property, source);
            return typeof value === "function" ? value.bind(source) : value;
          },
        });
      };
    },
  });
}

/** Patch an editor once, including form editors created after getConfigElement. */
export function patchConfigEditor(editor: any, patch: any): void {
  if (!editor || patchedEditors.has(editor)) return;
  patch_object(editor, patch);
  patchedEditors.add(editor);
}

/** Keep styling source when a native visual editor emits its updated config. */
export function restoreUix(source: any, config: any): void {
  if (!source || !config || typeof source !== "object" || typeof config !== "object") return;
  for (const key of ["uix", "card_mod"]) {
    if (Object.prototype.hasOwnProperty.call(source, key)) config[key] = source[key];
  }
  if (!Array.isArray(source.entities) || !Array.isArray(config.entities)) return;
  const used = new Set<number>();
  config.entities.forEach((entity: any, index: number) => {
    if (!entity || typeof entity !== "object" || Array.isArray(entity)) return;
    const matches = source.entities
      .map((entry: any, i: number) => ({ entry, i }))
      .filter(({ entry, i }: any) => !used.has(i) && entry && typeof entry === "object" &&
        !Array.isArray(entry) && entry.entity === entity.entity && entry.type === entity.type);
    const match = matches.find(({ i }: any) => i === index) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!match) return;
    used.add(match.i);
    for (const key of ["uix", "card_mod"]) {
      if (Object.prototype.hasOwnProperty.call(match.entry, key)) entity[key] = match.entry[key];
    }
  });
}

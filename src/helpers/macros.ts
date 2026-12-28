import type { MacroConfig, MacroParam } from "./apply_uix";

export function buildMacros(macros: Record<string, MacroConfig | string>, usedIn?: string): string {
  if (!macros || Object.keys(macros).length === 0) return "";
  const renderParam = (p: MacroParam): string =>
    typeof p === "string" ? p : `${p.name} = ${p.default}`;
  let entries: [string, MacroConfig | string][];
  if (!usedIn) {
    entries = Object.entries(macros);
  } else {
    // Transitively collect all macro names needed: start with those referenced
    // in usedIn, then recursively add any macros referenced within those macro
    // templates, until no new dependencies are found.
    const usedNames = new Set<string>();
    const queue: string[] = [];
    const macroNames = Object.keys(macros);
    for (const name of macroNames) {
      if (new RegExp(`\\b${name}\\b`).test(usedIn)) {
        usedNames.add(name);
        queue.push(name);
      }
    }
    let queueIndex = 0;
    while (queueIndex < queue.length) {
      const current = queue[queueIndex++];
      const config = macros[current];
      if (typeof config !== "string") {
        for (const name of macroNames) {
          if (!usedNames.has(name) && new RegExp(`\\b${name}\\b`).test(config.template)) {
            usedNames.add(name);
            queue.push(name);
          }
        }
      }
    }
    entries = Object.entries(macros).filter(([name]) => usedNames.has(name));
  }
  if (entries.length === 0) return "";
  return (
    entries
      .map(([name, config]) => {
        // String value: import the named macro from a custom_templates file.
        if (typeof config === "string") {
          return `{% from '${config}' import ${name} %}`;
        }
        const params = (config.params ?? []).map(renderParam).join(", ");
        if (config.returns) {
          // Follow HA's as_function convention: define the macro as macro_<name>
          // with `returns` as the last parameter (injected by as_function), then
          // expose it as <name> via the as_function filter so it can be called
          // as a regular function.
          const returnsParams = [
            ...(config.params ?? []).map(renderParam),
            "returns",
          ].join(", ");
          return (
            `{% macro macro_${name}(${returnsParams}) %}${config.template}{% endmacro %}\n` +
            `{% set ${name} = macro_${name} | as_function %}`
          );
        }
        return `{% macro ${name}(${params}) %}${config.template}{% endmacro %}`;
      })
      .join("\n") + "\n"
  );
}


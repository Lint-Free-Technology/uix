import { patch_object, patch_element } from "../helpers/patch_function";
import { apply_uix } from "../helpers/apply_uix";
import { await_element } from "../helpers/selecttree";
import { ModdedElement } from "../helpers/apply_uix";

/*
Patch the hui-entities-card specifically in order to handle individual styling of each row
*/

const patchedRows = new WeakSet<object>();
const rowsWrappers = new WeakMap<object, Function>();

function applyRow(card, row, config) {
  if (!row || config?.type === "custom:mod-card" || patchedRows.has(row)) return;
  patchedRows.add(row);

  const cls = config?.type ?
    `type-${config.type.replace?.(":", "-")}` : "type-entity";
  const apply = async () => {
    await await_element(row);
    patch_object(row, ModdedElement);
    apply_uix(row, "row", config?.uix ?? config?.card_mod, { config }, true, cls);
    row.removeEventListener("ll-rebuild", apply);
    row.addEventListener("ll-rebuild", apply);
  };

  Promise.all([card.updateComplete]).then(() => apply());
}

@patch_element("hui-entities-card")
class HuiEntitiesCardPatch extends ModdedElement {
  _rows;

  setConfig(_orig, config, ...rest) {
    const retval = _orig?.(config, ...rest);
    if (typeof this._rows !== "function" || rowsWrappers.get(this) === this._rows) return retval;

    const original = this._rows;
    const wrapper = (entities, ...args) => {
      const rows = original.call(this, entities, ...args);
      rows?.forEach((row, index) => applyRow(this, row, entities[index]));
      return rows;
    };
    this._rows = wrapper;
    rowsWrappers.set(this, wrapper);
    return retval;
  }

  _renderEntity(_orig, config, ...rest) {
    const retval = _orig?.(config, ...rest);
    applyRow(this, retval?.values?.[1], config);
    return retval;
  }
}

/*
Patch conditional row specifically as it creates rows dynamically
*/

@patch_element("hui-conditional-row")
class HuiConditionalRowPatch extends ModdedElement {
  _element;
  
  setConfig(_orig, config, ...args) {
    _orig?.(config, ...args);
    const row = this._element;
    if (!row) return;
    if (!config?.row || config?.row?.type === "custom:mod-card") return;
    
    const cls = config?.row?.type ? 
    `type-${config.row.type.replace?.(":", "-")}` : "type-entity";
    const apply = async () => {
      await await_element(row);
      patch_object(row, ModdedElement);
      apply_uix(row, "row", config.row.uix ?? config.row.card_mod, { config: config.row }, true, cls);
      row.addEventListener("ll-rebuild", apply);
    };

    Promise.all([this.updateComplete]).then(() => apply());
  }
}


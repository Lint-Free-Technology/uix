import { html, LitElement, nothing, PropertyValues, ReactiveController } from "lit";
import { 
  getNestedTemplateRawDelimiters, 
  HuiBadge, 
  HuiCard, 
  HuiCardFeature, 
  LovelaceElement, 
  UIX_FORGE_ALLOWED_CONFIG_KEYS, 
  UIX_FORGE_DEFAULT_TEMPLATE_VALUE, 
  UIX_FORGE_DEFAULT_GRID_OPTIONS,
  UIX_FORGE_FORGE_MOLDS, 
  UIX_FORGE_NESTED_TEMPLATE_CLOSE, 
  UIX_FORGE_NESTED_TEMPLATE_OPEN, 
  UIX_FORGE_PASSTHROUGH_MARKER, 
  UIX_FORGE_TYPE, UixForgeConfig, 
  UixForgeConfigBuilder, 
  UixForgeConfigPath, 
  UixMacroConfig, 
  UIX_FORGE_ARRAY_MERGE_STRATEGIES, 
  UIX_FORGE_MOLDS_WITH_BLANKS, 
  ignoreTemplate} from "./uix-forge-types";
import { property, state } from "lit/decorators.js";
import { getLovelaceRoot, hass, translate } from "../helpers/hass";
import { bind_template, hasTemplate, unbind_template } from "../helpers/templates";
import { apply_uix, buildMacros, buildBillets, UixConfig } from "../helpers/apply_uix";
import { UIX_FORGE_MOLD_CLASSES, UixForgeMold } from "./molds/uix-mold";
import { UixForgeSparkController } from "./sparks/uix-spark-controller";

declare global {
  interface HTMLElementTagNameMap {
    [UIX_FORGE_TYPE]: UixForge;
  }
}

function _mergeFoundryConfig(foundry: any, local: any, key?: string): any {
  if (foundry === undefined || foundry === null) return local ?? {};
  if (local === undefined || local === null) return foundry ?? {};

  if (Array.isArray(foundry) && Array.isArray(local)) {
    // Explicit local empty array clears inherited entries.
    if (local.length === 0) return [];

    const mergeKey = key && UIX_FORGE_ARRAY_MERGE_STRATEGIES[key];
    if (mergeKey) {
      const result: any[] = [...foundry];
      const strategy = typeof mergeKey === "string"
        ? { idKeys: [mergeKey], requireTypeMatch: false }
        : mergeKey;

      const getIds = (item: any, idKeys: string[]): Array<{ key: string; value: any }> => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        return idKeys
          .filter((idKey) => idKey in item && item[idKey] !== undefined && item[idKey] !== null)
          .map((idKey) => ({ key: idKey, value: item[idKey] }));
      };

      for (const localItem of local) {
        const localIds = getIds(localItem, strategy.idKeys);
        if (localIds.length === 0) {
          result.push(localItem);
          continue;
        }

        const foundIndex = result.findIndex((foundryItem) => {
          if (!foundryItem || typeof foundryItem !== "object" || Array.isArray(foundryItem)) return false;
          if (strategy.requireTypeMatch && foundryItem.type !== localItem.type) return false;
          return localIds.some(({ key: idKey, value }) => foundryItem[idKey] === value);
        });

        if (foundIndex === -1) {
          result.push(localItem);
        } else {
          result[foundIndex] = _mergeFoundryConfig(result[foundIndex], localItem, key);
        }
      }

      return result;
    } else {
      return local;
    }
  }

  if (
    typeof foundry !== "object" ||
    typeof local !== "object" ||
    Array.isArray(foundry) ||
    Array.isArray(local)
  ) {
    return local;
  }

  const result = { ...foundry };
  for (const k of Object.keys(local)) {
    const lv = local[k];
    const fv = result[k];
    if (
      lv !== null &&
      typeof lv === "object" &&
      fv !== null &&
      typeof fv === "object"
    ) {
      result[k] = _mergeFoundryConfig(fv, lv, k);
    } else {
      result[k] = lv;
    }
  }
  return result;
}

const LAYERED_OVERRIDE_INACTIVE = Symbol("layered-override-inactive");

function _isPlainObject(value: any): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function _cloneConfigValue(value: any): any {
  if (Array.isArray(value)) return value.map(_cloneConfigValue);
  if (_isPlainObject(value)) {
    const clone: Record<string, any> = {};
    for (const key of Object.keys(value)) {
      clone[key] = _cloneConfigValue(value[key]);
    }
    return clone;
  }
  return value;
}

function _layeredPathKey(path: string[]): string {
  return JSON.stringify(path);
}

function _isLayeredPathDisabled(path: string[], disabledPaths: UixForgeConfigPath[]): boolean {
  return disabledPaths.some((disabledPath) =>
    disabledPath.length <= path.length && disabledPath.every((segment, index) => segment === path[index])
  );
}

function _activeLayeredOverrideValues(
  value: any,
  disabledPaths: UixForgeConfigPath[],
  path: string[] = []
): any | typeof LAYERED_OVERRIDE_INACTIVE {
  if (_isLayeredPathDisabled(path, disabledPaths)) return LAYERED_OVERRIDE_INACTIVE;
  if (!_isPlainObject(value)) return _cloneConfigValue(value);

  const keys = Object.keys(value);
  if (keys.length === 0) return {};
  const result: Record<string, any> = {};
  let hasActiveChild = false;
  for (const key of keys) {
    const child = _activeLayeredOverrideValues(value[key], disabledPaths, [...path, key]);
    if (child === LAYERED_OVERRIDE_INACTIVE) continue;
    result[key] = child;
    hasActiveChild = true;
  }
  return hasActiveChild ? result : LAYERED_OVERRIDE_INACTIVE;
}

/** Return the Forge-owned portion of a layered overlay after disabled paths. */
export function activeLayeredOverrideValues(value: any, disabledPaths: UixForgeConfigPath[] = []): any {
  const active = _activeLayeredOverrideValues(value, disabledPaths);
  return active === LAYERED_OVERRIDE_INACTIVE ? {} : active;
}

function _composeLayeredValue(
  base: any,
  override: any,
  disabledPaths: UixForgeConfigPath[],
  templatePaths: ReadonlySet<string>,
  path: string[]
): any | typeof LAYERED_OVERRIDE_INACTIVE {
  if (_isLayeredPathDisabled(path, disabledPaths)) return LAYERED_OVERRIDE_INACTIVE;

  // Template output is one opaque replacement unit, even when it happens to
  // evaluate to a mapping or an array.
  if (templatePaths.has(_layeredPathKey(path))) return _cloneConfigValue(override);

  if (!_isPlainObject(override)) return _cloneConfigValue(override);

  const baseIsMapping = _isPlainObject(base);
  const result = baseIsMapping ? _cloneConfigValue(base) : {};
  const keys = Object.keys(override);
  if (keys.length === 0) return result;

  let hasActiveContribution = false;
  for (const key of keys) {
    const composed = _composeLayeredValue(
      baseIsMapping ? base[key] : undefined,
      override[key],
      disabledPaths,
      templatePaths,
      [...path, key]
    );
    if (composed === LAYERED_OVERRIDE_INACTIVE) continue;
    result[key] = composed;
    hasActiveContribution = true;
  }

  // A mapping whose only values are disabled must not materialize a new empty
  // parent. An explicitly-authored empty mapping remains a real replacement.
  if (!baseIsMapping && !hasActiveContribution) return LAYERED_OVERRIDE_INACTIVE;
  return result;
}

/** Compose an element-owned base with the active Forge override source. */
export function composeLayeredElementConfig(
  base: any,
  values: Record<string, any> = {},
  disabledPaths: UixForgeConfigPath[] = [],
  templatePaths: ReadonlySet<string> = new Set()
): any {
  const composed = _composeLayeredValue(base, values, disabledPaths, templatePaths, []);
  return composed === LAYERED_OVERRIDE_INACTIVE ? _cloneConfigValue(base ?? {}) : composed;
}

function _validateFoundryLayeredFields(foundry: any, name: string): void {
  if (foundry?.element_disabled_paths !== undefined) {
    throw new Error(`uix-forge: foundry '${name}' cannot set element_disabled_paths`);
  }
}

type ResolvedForgeConfig = {
  forge: any;
  element: any;
  elementBase: any;
  /** True when a local or Foundry-owned Native base is present. */
  hasElementBase: boolean;
  /** A concrete element type inherited from a Foundry, before local merging. */
  foundryElementType: any;
  hasFoundryElementType: boolean;
};

export function _resolveFoundryConfig(
  config: { foundry?: string; forge?: any; element?: any; element_base?: any },
  foundries?: Record<string, any>,
  ready = true,
  visited: Set<string> = new Set(),
  isTopLevel = true
): ResolvedForgeConfig | null {
  const foundryName = config.foundry;

  if (isTopLevel && (!foundries || (Object.keys(foundries).length === 0 && !ready))) {
    return null;
  }

  let result: ResolvedForgeConfig | null = null;

  if (foundryName) {
    // If the coordinator foundries haven't been loaded yet, return null to indicate "pending"
    if (!foundries || (Object.keys(foundries).length === 0 && !ready)) {
      return null;
    }
    const foundryData = foundries[foundryName];
    if (!foundryData) {
      throw new Error(`Foundry '${foundryName}' not found. Check that it is defined in the UIX integration.`);
    }
    _validateFoundryLayeredFields(foundryData, foundryName);
    if (visited.has(foundryName)) {
      throw new Error(`Circular foundry reference detected: '${foundryName}'.`);
    }
    const nextVisited = new Set(visited);
    nextVisited.add(foundryName);

    // Recursively resolve the foundry's own base (if it also references another foundry).
    const baseResolved = foundryData.foundry
      ? _resolveFoundryConfig({ foundry: foundryData.foundry }, foundries, ready, nextVisited, false)
      : {
        forge: {},
        element: {},
        elementBase: {},
        hasElementBase: false,
        foundryElementType: undefined,
        hasFoundryElementType: false,
      };
    if (baseResolved === null) return null;

    // foundryData overrides base, local config overrides foundry
    const foundryForge = _mergeFoundryConfig(baseResolved.forge, foundryData.forge);
    const foundryElement = _mergeFoundryConfig(baseResolved.element, foundryData.element);
    // A Foundry Native base is passed through to the wrapped element. In
    // particular, its native templates must not become Forge templates.
    const foundryElementBase = _mergeFoundryConfig(baseResolved.elementBase, foundryData.element_base);
    const foundryHasElementBase = baseResolved.hasElementBase
      || Object.prototype.hasOwnProperty.call(foundryData, "element_base");
    const foundryDefinesElementType = _isPlainObject(foundryData.element)
      && Object.prototype.hasOwnProperty.call(foundryData.element, "type");
    result = {
      forge: _mergeFoundryConfig(foundryForge, config.forge),
      element: _mergeFoundryConfig(foundryElement, config.element),
      elementBase: _mergeFoundryConfig(foundryElementBase, config.element_base),
      hasElementBase: foundryHasElementBase || Object.prototype.hasOwnProperty.call(config, "element_base"),
      foundryElementType: foundryDefinesElementType
        ? foundryData.element.type
        : baseResolved.foundryElementType,
      hasFoundryElementType: foundryDefinesElementType || baseResolved.hasFoundryElementType,
    };
  } else {
    result = {
      forge: config.forge ?? {},
      element: config.element ?? {},
      elementBase: config.element_base ?? {},
      hasElementBase: Object.prototype.hasOwnProperty.call(config, "element_base"),
      foundryElementType: undefined,
      hasFoundryElementType: false,
    };
  }

  if (isTopLevel && foundries) {
    const moldType = result.forge?.mold;
    const globalFoundry = foundries["global"];
    const globalMoldFoundry = moldType ? foundries[`global_${moldType}`] : undefined;
    const currentVisited = foundryName ? new Set(visited).add(foundryName) : new Set(visited);

    let inheritedForge = {};
    let inheritedElement = {};
    let inheritedElementBase = {};
    let inheritedHasElementBase = false;
    let inheritedFoundryElementType: any;
    let inheritedHasFoundryElementType = false;

    if (globalFoundry && foundryName !== "global") {
      const globalResolved = _resolveFoundryConfig({ foundry: "global" }, foundries, ready, currentVisited, false);
      if (globalResolved === null) return null;
      inheritedForge = _mergeFoundryConfig(inheritedForge, globalResolved.forge);
      inheritedElement = _mergeFoundryConfig(inheritedElement, globalResolved.element);
      inheritedElementBase = _mergeFoundryConfig(inheritedElementBase, globalResolved.elementBase);
      inheritedHasElementBase = inheritedHasElementBase || globalResolved.hasElementBase;
      if (globalResolved.hasFoundryElementType) {
        inheritedFoundryElementType = globalResolved.foundryElementType;
        inheritedHasFoundryElementType = true;
      }
    }

    if (globalMoldFoundry && foundryName !== `global_${moldType}`) {
      const globalMoldResolved = _resolveFoundryConfig({ foundry: `global_${moldType}` }, foundries, ready, currentVisited, false);
      if (globalMoldResolved === null) return null;
      inheritedForge = _mergeFoundryConfig(inheritedForge, globalMoldResolved.forge);
      inheritedElement = _mergeFoundryConfig(inheritedElement, globalMoldResolved.element);
      inheritedElementBase = _mergeFoundryConfig(inheritedElementBase, globalMoldResolved.elementBase);
      inheritedHasElementBase = inheritedHasElementBase || globalMoldResolved.hasElementBase;
      if (globalMoldResolved.hasFoundryElementType) {
        inheritedFoundryElementType = globalMoldResolved.foundryElementType;
        inheritedHasFoundryElementType = true;
      }
    }

    result = {
      forge: _mergeFoundryConfig(inheritedForge, result.forge),
      element: _mergeFoundryConfig(inheritedElement, result.element),
      elementBase: _mergeFoundryConfig(inheritedElementBase, result.elementBase),
      hasElementBase: inheritedHasElementBase || result.hasElementBase,
      foundryElementType: result.hasFoundryElementType
        ? result.foundryElementType
        : inheritedFoundryElementType,
      hasFoundryElementType: result.hasFoundryElementType || inheritedHasFoundryElementType,
    };
  }

  return result;
}

/**
 * Resolve only the fields needed to decide whether a named Foundry can be
 * selected by a contextual visual editor. This follows nested Foundry
 * inheritance but deliberately excludes global Foundries and local config.
 */
export function _resolveFoundryAnchor(
  foundryName: string,
  foundries?: Record<string, any>,
  ready = true
): { mold?: string; type?: string; hasInvalidElementType?: boolean; hasFoundryElementBase?: boolean } | null {
  const resolved = _resolveFoundryConfig(
    { foundry: foundryName },
    foundries,
    ready,
    new Set(),
    false
  );
  if (resolved === null) return null;
  const hasElementType = _isPlainObject(resolved.element)
    && Object.prototype.hasOwnProperty.call(resolved.element, "type");
  const elementType = hasElementType ? resolved.element.type : undefined;
  return {
    mold: typeof resolved.forge?.mold === "string" ? resolved.forge.mold : undefined,
    type: typeof elementType === "string" ? elementType : undefined,
    hasInvalidElementType: hasElementType && typeof elementType !== "string" ? true : undefined,
    hasFoundryElementBase: resolved.hasElementBase || undefined,
  };
}

function forgeStubConfig(
  mold: "card" | "badge",
  customType: string = UIX_FORGE_TYPE
): UixForgeConfig {
  return {
    type: `custom:${customType}`,
    forge: { mold },
    // The visual editor may receive a native element or a Foundry next. Do not
    // persist a placeholder type: it would conflict with a Foundry's type
    // anchor before the user has selected a real wrapped element.
  };
}

// Home Assistant's overlay owns the skeleton and its transition. Keep the
// release callback so a disconnected Forge cannot leave that overlay loading.
class ForgeSkeletonLoadingController implements ReactiveController {
  private loading = false;
  private release?: () => void;

  constructor(private host: UixForge) {
    host.addController(this);
  }

  hostConnected() {
    if (this.loading) this.announce(true);
  }

  hostDisconnected() {
    this.release?.();
    this.release = undefined;
  }

  hostUpdated() {
    const loading = this.host.isSkeletonLoading;
    if (loading === this.loading) return;
    this.loading = loading;
    this.announce(loading);
  }

  private announce(loading: boolean) {
    const detail: { loading: boolean; release?: () => void } = { loading };
    this.host.dispatchEvent(new CustomEvent("skeleton-loading", { detail, bubbles: true, composed: true }));
    this.release = loading ? detail.release : undefined;
  }
}

export class UixForge extends LitElement {
  @property({attribute: false}) hass: any;
  @property({attribute: false}) preview: boolean;
  @property({attribute: false}) layout: boolean;
  @property({attribute: false}) connectedWhileHidden: boolean;
  @property({attribute: false}) lovelace: any;
  // Properties passed through by hui-card-feature for card-feature mold
  @property({attribute: false}) context: any;
  @property({attribute: false}) color: any;
  @property({attribute: false}) position: any;
  @state() config: UixForgeConfig;
  @state() forgedElement: LovelaceElement;
  @state() templatesReady: boolean;
  @state() private _initializationFailed = false;
  private _mold: UixForgeMold;
  private _macros: UixMacroConfig;
  private _billets: Record<string, any>;
  private _templateNestingOpen: string;
  private _templateNestingClose: string;
  private _showError: boolean;
  private _forgeConfig: UixForgeConfigBuilder;
  private _forgedElementConfig: UixForgeConfigBuilder;
  private _layeredOverridesConfig: UixForgeConfigBuilder;
  private _layeredMode = false;
  private _layeredElementBaseConfig: any;
  private _layeredElementOverlaySource: any;
  private _layeredForgedElementConfig: any;
  private _layeredOverrideTemplatePaths = new Set<string>();
  private _sparkController: UixForgeSparkController;
  private _disconnectTimeout?: number;
  private _foundryUpdateListener?: EventListener;
  private _uixUpdateListener?: EventListener;
  private _resolvedUix?: any;
  private _delayedHass?: boolean;
  private _view: LovelaceElement;
  private _refreshForgeTemplatesInFlight = false;
  private _refreshForgeTemplatesPending = false;
  private _refreshOperation = 0;
  private _cancelTemplateRefresh?: () => void;
  private _templateGeneration = 0;
  private _transformError?: string;

  constructor() {
      super();
      this.connectedWhileHidden = true;
      this.templatesReady = false;
      this._showError = false;
      this._delayedHass = false;
      this._forgeConfig = new UixForgeConfigBuilder(this.refreshForge.bind(this));
      this._forgedElementConfig = new UixForgeConfigBuilder(this.refreshForgedElement.bind(this));
      this._layeredOverridesConfig = new UixForgeConfigBuilder(this._refreshLayeredForgedElement.bind(this));
      this._sparkController = new UixForgeSparkController(this);
      new ForgeSkeletonLoadingController(this);
  }

  public static getStubConfig(): UixForgeConfig {
    return forgeStubConfig("card");
  }

  public static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("uix-forge-editor");
  }

  /** Whether an element template observes a query-only Entities Spark result. */
  public hasQueryOnlyEntityTemplateReference(): boolean {
    const containsEntityResult = (value: any): boolean => {
      // Any use of uixForge may reach entities through bracket access, an
      // alias, or a macro. Refresh conservatively when it is referenced.
      if (typeof value === "string") return /\buixForge\b/.test(value);
      if (Array.isArray(value)) return value.some(containsEntityResult);
      return value !== null && typeof value === "object" && Object.values(value).some(containsEntityResult);
    };
    try {
      const resolved = this._resolveFoundry({ ...this.config });
      // An unresolved Foundry may still contain a consumer. Prefer a normal
      // template refresh over leaving that consumer stale when it resolves.
      // Imported macros may consume the query without their source appearing
      // in the configuration, so their presence requires a conservative rebind.
      return resolved === null
        || Object.keys(resolved.forge?.macros ?? {}).length > 0
        || Object.keys(resolved.forge?.billets ?? {}).length > 0
        || containsEntityResult(resolved.element)
        || containsEntityResult(resolved.forge?.uix);
    } catch (_error) {
      return true;
    }
  }

  private _applyBlankElementType(elementConfig: Record<string, any>, forgeConfig: Record<string, any> = this.forgeConfig): void {
    if (elementConfig.type) return;
    if (this._mold.isCard()) {
      elementConfig.type = "custom:uix-forge-blank-card";
      if (this._mold.isCardBlankClear()) elementConfig.clear = true;
    } else if (this._mold.isBadge()) {
      elementConfig.type = "custom:uix-forge-blank-badge";
      if (Array.isArray(forgeConfig.sparks) && forgeConfig.sparks.length > 0) {
        elementConfig.has_sparks = true;
      }
    }
  }

  private _builtInBlankBadgeConfig(): any {
    return this.forgedElementConfig ?? { type: "custom:uix-forge-blank-badge" };
  }

  private hasTemplateOrNestedTemplate(value: any): boolean {
    if (hasTemplate(value)) return true;
    if (typeof value === "string" && this._templateNestingPairs().some(({ open }) => value.includes(open))) return true;
    return false;
  }

  /**
   * Builds the active nested-template delimiter pairs for this forge instance.
   * The configured `template_nesting` pair is always included, and when possible
   * an inferred statement pair (for example `<%`/`%>`) is added alongside it.
   */
  private _templateNestingPairs(): Array<{ open: string; close: string }> {
    const pairs: Array<{ open: string; close: string }> = [];
    const addPair = (open: string, close: string) => {
      if (!pairs.some((pair) => pair.open === open && pair.close === close)) {
        pairs.push({ open, close });
      }
    };
    addPair(this._templateNestingOpen, this._templateNestingClose);
    const openChar = this._templateNestingOpen.charAt(0);
    const closeChar = this._templateNestingClose.charAt(this._templateNestingClose.length - 1);
    if (this._templateNestingOpen.length > 1 && this._templateNestingClose.length > 1) {
      addPair(`${openChar}%`, `%${closeChar}`);
    }
    return pairs;
  }

  private _stripPassthroughNesting(value: string): string {
    let output = value;
    for (const { open, close } of this._templateNestingPairs()) {
      const passthroughOpen = open.charAt(0) + open;
      const passthroughClose = close + close.charAt(close.length - 1);
      output = output
        .split(passthroughOpen).join(open)
        .split(passthroughClose).join(close);
    }
    return output;
  }

  private _hasNonPassthroughTemplateOrNestedTemplate(value: string): boolean {
    let masked = value;
    for (const { open, close } of this._templateNestingPairs()) {
      const passthroughOpen = open.charAt(0) + open;
      const passthroughClose = close + close.charAt(close.length - 1);
      masked = masked
        .split(passthroughOpen).join("")
        .split(passthroughClose).join("");
    }
    return this.hasTemplateOrNestedTemplate(masked);
  }

  private _replaceNestedTemplateDelimiters(value: string): string {
    type PassthroughDelimiterMapping = {
      passthroughOpenMarker: string;
      passthroughCloseMarker: string;
      open: string;
      close: string;
    };
    let output = value;
    const passthroughDelimiters: PassthroughDelimiterMapping[] = [];
    for (let pairIndex = 0; pairIndex < this._templateNestingPairs().length; pairIndex++) {
      const { open, close } = this._templateNestingPairs()[pairIndex];
      const passthroughOpen = open.charAt(0) + open;
      const passthroughClose = close + close.charAt(close.length - 1);
      const passthroughOpenMarker = `##UIX_FORGE_NESTED_PASSTHROUGH_OPEN_${pairIndex}##`;
      const passthroughCloseMarker = `##UIX_FORGE_NESTED_PASSTHROUGH_CLOSE_${pairIndex}##`;
      passthroughDelimiters.push({ passthroughOpenMarker, passthroughCloseMarker, open, close });
      output = output
        .split(passthroughOpen).join(passthroughOpenMarker)
        .split(passthroughClose).join(passthroughCloseMarker);
    }
    for (const { open, close } of this._templateNestingPairs()) {
      const { openRaw, closeRaw } = getNestedTemplateRawDelimiters(open);
      output = output
        .split(open).join(openRaw)
        .split(close).join(closeRaw);
    }
    for (const { passthroughOpenMarker, passthroughCloseMarker, open, close } of passthroughDelimiters) {
      output = output
        .split(passthroughOpenMarker).join(open)
        .split(passthroughCloseMarker).join(close);
    }
    return output;
  }

  private _validateLayeredConfig(resolvedElementBase: any, hasElementBase: boolean): boolean {
    if (this.config.element_disabled_paths !== undefined && !hasElementBase) {
      throw new Error("uix-forge: element_disabled_paths requires element_base");
    }
    if (!hasElementBase) return false;
    if (!_isPlainObject(resolvedElementBase) || !resolvedElementBase.type) {
      throw new Error("uix-forge: layered configuration requires element_base.type");
    }
    if (!_isPlainObject(this._layeredElementOverlaySource)) {
      throw new Error("uix-forge: layered element must be a mapping");
    }
    if (Object.prototype.hasOwnProperty.call(this._layeredElementOverlaySource, "type")) {
      throw new Error("uix-forge: layered element cannot override type; set it in element_base");
    }
    if (this.config.element_disabled_paths !== undefined && !Array.isArray(this.config.element_disabled_paths)) {
      throw new Error("uix-forge: element_disabled_paths must be a list of key paths");
    }

    const values = this._layeredElementOverlaySource ?? {};
    const seenPaths = new Set<string>();
    for (const path of this.config.element_disabled_paths ?? []) {
      if (!Array.isArray(path) || path.length === 0 || path.some((segment) => typeof segment !== "string" || segment.length === 0)) {
        throw new Error("uix-forge: each disabled override path must be a non-empty list of keys");
      }
      const pathKey = _layeredPathKey(path);
      if (seenPaths.has(pathKey)) {
        throw new Error(`uix-forge: duplicate disabled override path ${path.join(".")}`);
      }
      seenPaths.add(pathKey);

      let current: any = values;
      for (let index = 0; index < path.length; index++) {
        if (!_isPlainObject(current) || !Object.prototype.hasOwnProperty.call(current, path[index])) {
          throw new Error(`uix-forge: disabled element path ${path.join(".")} does not exist in the resolved element overlay`);
        }
        current = current[path[index]];
        if (index < path.length - 1 && Array.isArray(current)) {
          throw new Error("uix-forge: disabled override paths cannot address array entries");
        }
      }
    }
    return true;
  }

  /**
   * A Foundry may declare its reusable type in `element`. A UI-backed
   * consumer repeats that concrete type in its local element_base as the
   * Native editor anchor. The inherited type is not a Forge override and must
   * therefore be removed before normal layered-overlay validation.
   */
  private _prepareLayeredOverlay(
    resolvedElement: any,
    resolvedElementBase: any,
    hasElementBase: boolean,
    foundryElementType: any,
    hasFoundryElementType: boolean
  ): any {
    const overlay = _cloneConfigValue(resolvedElement);
    if (!hasElementBase || !hasFoundryElementType) return overlay;

    if (typeof foundryElementType !== "string" || /[{%]|<<|>>/.test(foundryElementType)) {
      throw new Error("uix-forge: foundry element.type must be a concrete string when element_base is set");
    }
    if (!_isPlainObject(resolvedElementBase) || resolvedElementBase.type !== foundryElementType) {
      throw new Error("uix-forge: foundry element.type must match element_base.type");
    }
    if (_isPlainObject(this.config?.element) && Object.prototype.hasOwnProperty.call(this.config.element, "type")) {
      throw new Error("uix-forge: local layered element cannot override a Foundry type");
    }
    if (!_isPlainObject(overlay) || overlay.type !== foundryElementType) {
      throw new Error("uix-forge: foundry element.type was overridden before layered composition");
    }
    delete overlay.type;
    return overlay;
  }

  private _collectLayeredTemplatePaths(value: any, path: string[] = [], paths = new Set<string>()): Set<string> {
    if (typeof value === "string" && this.hasTemplateOrNestedTemplate(value)) {
      paths.add(_layeredPathKey(path));
      return paths;
    }
    if (value !== null && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        this._collectLayeredTemplatePaths(child, [...path, key], paths);
      }
    }
    return paths;
  }

  private _clearTemplateBindings(config?: UixForgeConfigBuilder): void {
    const bindings = config?.bindings?.();
    if (!bindings) return;
    bindings.forEach((binding) => unbind_template(binding.callback));
    bindings.clear();
  }

  private _refreshLayeredForgedElement(path: UixForgeConfigPath = []): void {
    this._layeredForgedElementConfig = composeLayeredElementConfig(
      this._layeredElementBaseConfig,
      this._layeredOverridesConfig.config,
      this.config.element_disabled_paths ?? [],
      this._layeredOverrideTemplatePaths
    );
    if (this.templatesReady) this.refreshForgedElement(path);
  }

  private _setLayeredOverrides(values: any): void {
    // This builder is inactive in layered mode. Clear any subscriptions left
    // from an earlier non-layered configuration before activating overrides.
    this._clearTemplateBindings(this._forgedElementConfig);
    this._clearTemplateBindings(this._layeredOverridesConfig);
    this._layeredOverrideTemplatePaths = this._collectLayeredTemplatePaths(values);
    this._layeredOverridesConfig.nestedTemplateOpen = this._templateNestingPairs().map(({ open }) => open);
    this._layeredOverridesConfig.config = activeLayeredOverrideValues(values, this.config.element_disabled_paths ?? []);
    this._refreshLayeredForgedElement();
  }

  private _clearLayeredConfig(): void {
    this._layeredElementBaseConfig = undefined;
    this._layeredForgedElementConfig = undefined;
    this._layeredOverrideTemplatePaths.clear();
    this._clearTemplateBindings(this._layeredOverridesConfig);
  }

  private _templateConfig(): UixForgeConfig {
    if (!this._layeredMode) return this.config;
    return {
      ...this.config,
      element_base: this._layeredElementBaseConfig,
      element: this._layeredElementOverlaySource,
    };
  }

  private _resolveFoundry(
    config: { foundry?: string; forge?: any; element?: any; element_base?: any },
    visited: Set<string> = new Set()
  ): ResolvedForgeConfig | null {
    const coordinator = (window as any).uixCoordinator;
    return _resolveFoundryConfig(config, coordinator?.foundries, coordinator?.ready, visited);
  }

  public setConfig(config: UixForgeConfig) {
    if (!config) throw new Error("No config");
    if (!config.foundry && !config.forge) {
      throw new Error("uix-forge: forge config or foundry is required");
    }
    if ((config as any).visibility) {
      throw new Error("uix-forge: 'visibility' config key is not supported, use 'forge.hidden' with a template instead");
    }
    Object.keys(config).forEach((k) => {
      if (!UIX_FORGE_ALLOWED_CONFIG_KEYS.includes(k)) {
        throw new Error(`uix-forge: unexpected config key ${k}`);
      }
    });

    this.invalidateTemplates();
    this.config = config;

    try {
      const resolved = this._resolveFoundry(config);
      if (!resolved) {
        // Foundry not yet available – defer until foundries are loaded
        if (!this._foundryUpdateListener) {
          this._foundryUpdateListener = () => this._onFoundryUpdate();
          window.addEventListener("uix-foundries-updated", this._foundryUpdateListener);
        }
        return;
      }

      this._resolvedUix = resolved.forge?.uix;
      this._applyResolvedConfig(resolved);
    } catch (err) {
      this._initializationFailed = true;
      this._mold?.refresh(["hidden"]);
      throw err;
    }
  }

  private _setResolvedLayeredState(resolved: ResolvedForgeConfig): void {
    this._layeredElementOverlaySource = this._prepareLayeredOverlay(
      resolved.element,
      resolved.elementBase,
      resolved.hasElementBase,
      resolved.foundryElementType,
      resolved.hasFoundryElementType,
    );
    this._layeredMode = this._validateLayeredConfig(resolved.elementBase, resolved.hasElementBase);
  }

  private _applyResolvedConfig(resolved: ResolvedForgeConfig) {
    this._initializationFailed = false;
    const { forge: resolvedForge, element: resolvedElement, elementBase: resolvedElementBase, hasElementBase } = resolved;
    if (!resolvedForge || Object.keys(resolvedForge).length === 0) {
      throw new Error("uix-forge: forge config is required (not provided locally or via foundry)");
    }
    // Only support card, badge, row, section, and picture-element molds at this time
    if (!resolvedForge.mold || !UIX_FORGE_FORGE_MOLDS.includes(resolvedForge.mold)) {
      throw new Error(`uix-forge: only forge molds of ${UIX_FORGE_FORGE_MOLDS.join(", ")} are supported at this time`);
    }
    this._setResolvedLayeredState(resolved);
    const allowsUnresolvedVisualElement = resolvedForge.mold === "card" || resolvedForge.mold === "badge";
    if (!this._layeredMode && (!resolvedElement || Object.keys(resolvedElement).length === 0) && !UIX_FORGE_MOLDS_WITH_BLANKS.includes(resolvedForge.mold) && !allowsUnresolvedVisualElement) {
      throw new Error("uix-forge: element config is required (not provided locally or via foundry)");
    }
    if (resolvedForge.macros && typeof resolvedForge.macros !== "object") {
      throw new Error("uix-forge: forge macros must be an object");
    }
    if (resolvedForge.billets && typeof resolvedForge.billets !== "object") {
      throw new Error("uix-forge: forge billets must be an object");
    }
    if (resolvedForge.billets) {
      // Validate billets eagerly and synchronously — throws from setConfig so HA shows the error card
      buildBillets(resolvedForge.billets, undefined, true);
    }
    if (resolvedForge.template_nesting && typeof resolvedForge.template_nesting !== "string") {
      throw new Error("uix-forge: forge template_nesting must be a string");
    }
    if (resolvedForge.template_nesting && resolvedForge.template_nesting.length !== 4) {
      throw new Error("uix-forge: forge template_nesting must be four characters");
    }
    if (resolvedForge.delayed_hass !== undefined && typeof resolvedForge.delayed_hass !== "boolean") {
      throw new Error("uix-forge: forge delayed_hass must be a boolean");
    }
    this._mold = new UIX_FORGE_MOLD_CLASSES[resolvedForge.mold](this);
    this._macros = resolvedForge.macros;
    this._billets = resolvedForge.billets;
    this._showError = resolvedForge.show_error || false;
    this._delayedHass = resolvedForge.delayed_hass === true;

    this._templateNestingOpen = resolvedForge.template_nesting ? resolvedForge.template_nesting.slice(0, 2) : UIX_FORGE_NESTED_TEMPLATE_OPEN;
    this._templateNestingClose = resolvedForge.template_nesting ? resolvedForge.template_nesting.slice(2) : UIX_FORGE_NESTED_TEMPLATE_CLOSE;
    const nestedTemplateOpen = this._templateNestingPairs().map(({ open }) => open);
    this._forgeConfig.nestedTemplateOpen = nestedTemplateOpen;
    this._forgedElementConfig.nestedTemplateOpen = nestedTemplateOpen;
    this._layeredOverridesConfig.nestedTemplateOpen = nestedTemplateOpen;
    const forgeConfig = { ...resolvedForge };
    delete forgeConfig.type;
    delete forgeConfig.mold;
    delete forgeConfig.macros;
    delete forgeConfig.billets;
    delete forgeConfig.show_error;
    delete forgeConfig.delayed_hass;
    delete forgeConfig.template_nesting;
    delete forgeConfig.uix;
    this.forgeConfig = forgeConfig;
    const elementConfig = { ...resolvedElement };
    if (!this._layeredMode) {
      if (elementConfig.state_color !== undefined && elementConfig.color === undefined) {
        elementConfig.color = elementConfig.state_color === true ? "state" : elementConfig.state_color === false ? "none" : undefined;
        delete elementConfig.state_color;
      }
      if ((this.config.color !== undefined || this.config.state_color !== undefined) && !elementConfig.color) {
        const configStateColorMigrated: string = this.config.state_color === true ? "state" : this.config.state_color === false ? "none" : undefined;
        elementConfig.color = this.config.color ?? configStateColorMigrated;
      }
      if (this.config?.entities !== undefined) {
        elementConfig.entities = [...this.config.entities, ...(elementConfig.entities ?? [])];
      }
      this._applyBlankElementType(elementConfig, forgeConfig);
    }

    if (this._layeredMode) {
      this._layeredElementBaseConfig = _cloneConfigValue(resolvedElementBase);
      this._setLayeredOverrides(this._layeredElementOverlaySource);
    } else {
      this._clearLayeredConfig();
      this.forgedElementConfig = elementConfig;
    }
    const { refreshOperation, cancelled } = this.beginTemplateRefresh();
    const templateGeneration = this._templateGeneration;
    const elementConfigBuilder = this._layeredMode ? this._layeredOverridesConfig : this._forgedElementConfig;
    const templatesBound = this.bindForgeAndElementTemplates(elementConfigBuilder, templateGeneration);
    // Foundry resolution can complete after the initial Lit update. Its mold
    // and Forge config are not reactive, so request the placeholder explicitly.
    if (this.isSkeletonLoading) {
      this.requestUpdate();
      this._mold.refresh(["hidden"]);
    }
    void Promise.race([
      templatesBound.then(() => true),
      cancelled.then(() => false),
    ]).then((templatesReady) => {
      if (!templatesReady || !this.isTemplateGenerationCurrent(templateGeneration)) return;
      if (!this.forgedElement) {
        this.forgeElement();
      }
      this.templatesReady = true;
      this.refreshForge([]);
    }, (err) => {
      if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
      console.error("UIX Forge: Error applying forge config:", err);
      this._initializationFailed = true;
      this._mold.refresh(["hidden"]);
    }).then(() => this.completeTemplateRefresh(refreshOperation));
  }

  private _mergeForgeMacros(uixConfig?: UixConfig): UixConfig | undefined {
    if (!this._macros || Object.keys(this._macros).length === 0) return uixConfig;
    if (!uixConfig) return uixConfig;
    return {
      ...uixConfig,
      macros: { ...this._macros, ...(uixConfig.macros ?? {}) },
    };
  }

  private _mergeForgeBillets(uixConfig?: UixConfig): UixConfig | undefined {
    if (!this._billets || Object.keys(this._billets).length === 0) return uixConfig;
    if (!uixConfig) return uixConfig;
    return {
      ...uixConfig,
      billets: { ...this._billets, ...(uixConfig.billets ?? {}) },
    };
  }

  private _mergeForgeUix(uixConfig?: UixConfig): UixConfig | undefined {
    return this._mergeForgeBillets(this._mergeForgeMacros(uixConfig));
  }

  get forgedElementConfig() {
    const config = this._layeredMode ? this._layeredForgedElementConfig : this._forgedElementConfig.config;
    try {
      const mergedConfig = !config?.uix
        ? config
        : (() => {
          const mergedUix = this._mergeForgeUix(config.uix);
          return mergedUix === config.uix ? config : { ...config, uix: mergedUix };
        })();
      const transformed = this._sparkController.transformConfig(mergedConfig);
      this._transformError = undefined;
      return transformed;
    } catch (error: any) {
      const message = error instanceof Error ? error.message : String(error);
      if (this._transformError !== message) console.error("UIX Forge: Error applying transform Spark:", error);
      this._transformError = message;
      return this._transformErrorConfig(message, config);
    }
  }

  /** Build a valid target configuration for the active mold's native renderer. */
  private _transformErrorConfig(message: string, originalConfig: any): any {
    const content = `### UIX Forge\n\nUnable to apply a configuration transform:\n\n> ${message}`;
    if (this._mold?.isBadge()) return { type: "error", error: message, origConfig: originalConfig };
    if (this._mold?.isRow()) return { type: "section", label: `UIX Forge: ${message}` };
    if (this._mold?.isPictureElement()) return { type: "icon", icon: "mdi:alert-circle", title: `UIX Forge: ${message}` };
    if (this._mold?.isSection()) return { type: "grid", cards: [{ type: "markdown", content }] };
    return { type: "markdown", content };
  }

  set forgedElementConfig(config: any) {
    if (this._layeredMode) {
      this._layeredForgedElementConfig = config;
    } else {
      this._forgedElementConfig.config = config;
    }
  }

  get forgeConfig() {
    return this._forgeConfig.config;
  }

  set forgeConfig(config: any) {
    this._forgeConfig.config = config;
  }

  // Do not show a skeleton while visibility may be hidden or unresolved.
  // When an element already exists, the overlay can derive its skeleton.
  get isSkeletonLoading(): boolean {
    return ["card", "badge", "badge_as_card", "row_as_card", "card_as_badge", "row_as_badge"].includes(this._mold?.type) && !this.templatesReady && !this._initializationFailed &&
      !this.forgedElement?.hidden && !this._mold.hidden() &&
      (this.forgeConfig?.hidden === undefined || this.forgeConfig.hidden === false) &&
      !!customElements.get("ha-skeleton");
  }

  get hidden() {
    if (!this._mold) return true;
    if (this._mold.isPreview()) return false;
    if (!this.templatesReady) return !this.isSkeletonLoading;
    if (this.forgedElement?.hidden) return true;
    let error = false;
    error = this._mold.isError();
    // A transform failure is Forge-owned and must remain visible long enough
    // to diagnose it, even when ordinary Home Assistant target errors are
    // normally hidden by forge.show_error.
    if (this._transformError) return false;
    if (error) return !this._showError;
    return this.hiddenByConfig() || this._mold.hidden();
  }

  get mold() {
    return this._mold;
  }

  public getGridOptions() {
    if (!this._mold) return {};
    const cardPlacement = ["card", "badge_as_card", "row_as_card"].includes(this._mold.type);
    const configured = this.forgeConfig?.grid_options;
    if (!cardPlacement || configured === undefined || configured === null) {
      return this._mold.getGridOptions();
    }

    // A whole-value template can produce a JSON object. Until it resolves,
    // use the same default as a Forge without a wrapped card.
    let options = configured;
    if (typeof options === "string") {
      try { options = JSON.parse(options); } catch (_error) { return UIX_FORGE_DEFAULT_GRID_OPTIONS; }
    }
    if (!options || typeof options !== "object" || Array.isArray(options)) return UIX_FORGE_DEFAULT_GRID_OPTIONS;

    const result: Record<string, number | string> = {};
    for (const key of ["rows", "columns", "min_rows", "max_rows", "min_columns", "max_columns"]) {
      if (!(key in options)) continue;
      const value = options[key];
      if ((key === "rows" && value === "auto") || (key === "columns" && value === "full")) {
        result[key] = value;
        continue;
      }
      const numeric = typeof value === "number" ? value :
        typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN;
      if (Number.isSafeInteger(numeric) && numeric > 0) {
        result[key] = numeric;
      } else if (key === "rows" || key === "columns") {
        result[key] = UIX_FORGE_DEFAULT_GRID_OPTIONS[key];
      }
    }
    return result;
  }

  public async computeCardSize() {
    // only called for cards
    if (!this.templatesReady) return 1;
    if (!this.forgedElement) return 1;
    return await this.forgedElement.getCardSize?.() || 1;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._mold?.connectedCallback();
    this._sparkController.connectedCallback();

    if (!this._uixUpdateListener) {
      this._uixUpdateListener = (ev: Event) => this._onUixUpdate(ev);
      document.addEventListener("uix-update", this._uixUpdateListener);
    }

    // Listen for foundry updates from the coordinator
    if (this.config?.foundry && !this._foundryUpdateListener) {
      this._foundryUpdateListener = () => this._onFoundryUpdate();
      window.addEventListener("uix-foundries-updated", this._foundryUpdateListener);
    }

    if (this._disconnectTimeout) {
      clearTimeout(this._disconnectTimeout);
      this._disconnectTimeout = undefined;
      return;
    }
    if (this.forgedElement && !this.templatesReady) {
      const resolved = this._resolveFoundry({ ...this.config });
      if (!resolved) return;
      this._resolvedUix = resolved.forge?.uix;
      this._setResolvedLayeredState(resolved);
      const forgeConfig = { ...resolved.forge };
      delete forgeConfig.type;
      delete forgeConfig.mold;
      delete forgeConfig.macros;
      delete forgeConfig.billets;
      delete forgeConfig.show_error;
      delete forgeConfig.delayed_hass;
      delete forgeConfig.template_nesting;
      delete forgeConfig.uix;
      const elementConfig = { ...resolved.element };
      if (!this._layeredMode) {
        if (elementConfig.state_color !== undefined && elementConfig.color === undefined) {
          elementConfig.color = elementConfig.state_color === true ? "state" : elementConfig.state_color === false ? "none" : undefined;
          delete elementConfig.state_color;
        }
        if ((this.config.color !== undefined || this.config.state_color !== undefined) && !elementConfig.color) {
          const configStateColorMigrated: string = this.config.state_color === true ? "state" : this.config.state_color === false ? "none" : undefined;
          elementConfig.color = this.config.color ?? configStateColorMigrated;
        }
        if (this.config?.entities !== undefined) {
          elementConfig.entities = [...this.config.entities, ...(elementConfig.entities ?? [])];
        }
        this._applyBlankElementType(elementConfig, forgeConfig);
      }
      this.forgeConfig = forgeConfig;
      if (this._layeredMode) {
        this._layeredElementBaseConfig = _cloneConfigValue(resolved.elementBase);
        this._setLayeredOverrides(this._layeredElementOverlaySource);
      } else {
        this.forgedElementConfig = { ...elementConfig };
      }
      const templateGeneration = this._templateGeneration;
      const elementConfigBuilder = this._layeredMode ? this._layeredOverridesConfig : this._forgedElementConfig;
      this.bindForgeAndElementTemplates(elementConfigBuilder, templateGeneration).then(() => {
        if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
        this.templatesReady = true;
        this.refreshForge([]);
      });
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._mold?.disconnectedCallback();
    this._sparkController.disconnectedCallback();

    if (this._uixUpdateListener) {
      document.removeEventListener("uix-update", this._uixUpdateListener);
      this._uixUpdateListener = undefined;
    }

    if (this._foundryUpdateListener) {
      window.removeEventListener("uix-foundries-updated", this._foundryUpdateListener);
      this._foundryUpdateListener = undefined;
    }

    // Delay unbinding to allow for quick reconnects without rebinding
    this._disconnectTimeout = window.setTimeout(() => {
      super.disconnectedCallback();
      this.invalidateTemplates();
      this._disconnectTimeout = undefined;
    }, 1000); // 1000ms timeout, adjust as needed
  }

  private _onFoundryUpdate() {
    if (!this.config) return;
    // If the forge was waiting for foundry to load initially, complete setup now
    if (!this._mold) {
      try {
        const resolved = this._resolveFoundry({ ...this.config });
        if (!resolved) return;
        this._resolvedUix = resolved.forge?.uix;
        this._applyResolvedConfig(resolved);
      } catch (err) {
        this._initializationFailed = true;
        this._mold?.refresh(["hidden"]);
        console.error("UIX Forge: Error applying foundry config:", err);
      }
      return;
    }
    // Otherwise refresh templates with updated foundry data
    this.refreshForgeTemplates();
  }

  private _onUixUpdate(ev: Event) {
    if (!(ev as CustomEvent).detail?.variablesChanged) return;
    if (!this.config) return;
    this.refreshForgeTemplates();
  }

  private _parseLayeredTemplateValue(value: any): { value: any; opaque: boolean } {
    if (typeof value !== "string") return { value, opaque: false };
    const trimmed = value.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return { value, opaque: false };
    try {
      return { value: JSON.parse(trimmed), opaque: true };
    } catch (_err) {
      // A template can legitimately produce a string that resembles JSON. Only
      // valid JSON is structural output; all other output stays a string.
      return { value, opaque: false };
    }
  }

  /**
   * Structural JSON is meaningful for layered overrides and the data-bearing
   * fields of transform Sparks. Ordinary Forge template values deliberately
   * retain the long-standing scalar-string behaviour.
   */
  private _parseStructuralSparkTemplateResult(path: string[]): boolean {
    if (path[0] !== "sparks" || !/^(0|[1-9]\d*)$/.test(path[1] ?? "")) return false;
    const spark = this._forgeConfig.config?.sparks?.[Number(path[1])];
    if (spark?.type === "config") {
      return path[2] === "patches" && /^(0|[1-9]\d*)$/.test(path[3] ?? "") && path[4] === "value";
    }
    if (spark?.type === "entities") {
      return ["entities", "filter", "sort", "element"].includes(path[2]);
    }
    return false;
  }

  private async bindTemplates(
    base: any,
    current: any = undefined,
    path: string[] = [],
    parseStructuralResults = false,
    templateGeneration = this._templateGeneration,
    includeQueryOnlyEntities = true,
    deferInitialRefresh = false,
  ) {
    const hs = await hass();
    if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
    if (current === undefined) {
      current = base.config;
    }
    for (const k of Object.keys(current)) {
      if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
      if (current[k] === undefined) continue;
      if (current[k] === null) continue;
      if (k === "uix") continue;
      const currentPath = [...path, k];
      if (typeof current[k] === "object" || Array.isArray(current[k])) {
        await this.bindTemplates(base, current[k], currentPath, parseStructuralResults, templateGeneration, includeQueryOnlyEntities, deferInitialRefresh);
      } else if (
        typeof current[k] === "string" &&
        this._stripPassthroughNesting(current[k]) !== current[k] &&
        !this._hasNonPassthroughTemplateOrNestedTemplate(current[k])
      ) {
        // Passthrough template: strip one nesting level and pass through to the inner forge
        const passthrough = this._stripPassthroughNesting(current[k]);
        base.nested = { keys: currentPath, value: UIX_FORGE_PASSTHROUGH_MARKER + passthrough };
      } else if (this.hasTemplateOrNestedTemplate(current[k])) {
        // If already bound, unbind first
        const bindingPath = currentPath.join("|");
        if (base.hasBinding(bindingPath)) {
          const binding = base.getBinding(bindingPath);
          base.deleteBinding(bindingPath);
          if (binding) {
            unbind_template(binding.callback);
          }
        }
        if (ignoreTemplate(current[k])) {
          base.nested = { keys: currentPath, value: current[k] };
          continue;
        }
        const template = this._replaceNestedTemplateDelimiters(current[k]);
        const macroStr = buildMacros(this._macros, template);
        const billetStr = buildBillets(this._billets, macroStr + template);
        const callback = (res: any) => {
          if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
          let opaque = false;
          if (typeof res === "string") {
            res = translate(hs, res);
          }
          if (parseStructuralResults || this._parseStructuralSparkTemplateResult(currentPath)) {
            const parsed = this._parseLayeredTemplateValue(res);
            res = parsed.value;
            opaque = parsed.opaque;
          }
          base.nested = { keys: currentPath, value: res, opaque };
          // The section grid must re-read a grid template even while other
          // Forge templates are still loading and there is no wrapped card.
          if (base === this._forgeConfig && currentPath[0] === "grid_options" && this.isSkeletonLoading) {
            this.dispatchEvent(new CustomEvent("card-updated", { bubbles: true, composed: true }));
          }
          // A layered overlay is composed separately from its template builder.
          // Recompose as soon as an overlay value arrives, including during the
          // initial binding pass before templatesReady becomes true.
          if (this.templatesReady || (!deferInitialRefresh && (parseStructuralResults || this._parseStructuralSparkTemplateResult(currentPath)))) {
            base.refreshCallback?.(currentPath);
          }
        };
        await bind_template(
          callback,
          `${macroStr}${billetStr}${template}`,
          { config: this._templateConfig(), uixForge: this._sparkController.templateVariables(includeQueryOnlyEntities), ...this._mold.templateVariables() },
          UIX_FORGE_DEFAULT_TEMPLATE_VALUE
        );
        if (!this.isTemplateGenerationCurrent(templateGeneration)) {
          unbind_template(callback);
          return;
        }
        base.setBinding(bindingPath, callback);
      } else if (typeof current[k] === "string") {
        base.nested = { keys: currentPath, value: translate(hs, current[k]) };
      }
    }
  }

  /** Resolve Spark source templates before binding element templates that consume query results. */
  private async bindForgeAndElementTemplates(elementConfigBuilder: any, templateGeneration: number) {
    await Promise.all([
      this.bindTemplates(this._forgeConfig, undefined, [], false, templateGeneration, false, true),
      this._forgeConfig.configIsReady(),
    ]);
    if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
    await this._sparkController.prepareSelection(this.forgeConfig.sparks, hass);
    if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
    this._sparkController.setConfig(this.forgeConfig.sparks);
    await Promise.all([
      this.bindTemplates(elementConfigBuilder, undefined, [], this._layeredMode, templateGeneration),
      elementConfigBuilder.configIsReady(),
    ]);
  }

  private invalidateTemplates() {
    this.cancelTemplateRefresh();
    this._clearTemplateBindings(this._forgeConfig);
    this._clearTemplateBindings(this._forgedElementConfig);
    this._clearTemplateBindings(this._layeredOverridesConfig);
    this._templateGeneration += 1;
    this.templatesReady = false;
    return this._templateGeneration;
  }

  private isTemplateGenerationCurrent(templateGeneration: number) {
    return templateGeneration === this._templateGeneration;
  }

  private canRenderTemplateGeneration(templateGeneration: number) {
    return this.templatesReady && this.isTemplateGenerationCurrent(templateGeneration);
  }

  private beginTemplateRefresh() {
    this.cancelTemplateRefresh();
    this._refreshForgeTemplatesInFlight = true;
    this._refreshForgeTemplatesPending = false;
    let cancel!: () => void;
    const cancelled = new Promise<void>((resolve) => {
      cancel = resolve;
    });
    this._cancelTemplateRefresh = cancel;
    return { refreshOperation: ++this._refreshOperation, cancelled };
  }

  private cancelTemplateRefresh() {
    this._cancelTemplateRefresh?.();
    this._cancelTemplateRefresh = undefined;
  }

  private completeTemplateRefresh(refreshOperation: number) {
    if (refreshOperation !== this._refreshOperation) return;
    this._cancelTemplateRefresh = undefined;
    this._refreshForgeTemplatesInFlight = false;
    if (!this._refreshForgeTemplatesPending) return;
    this._refreshForgeTemplatesPending = false;
    void Promise.resolve()
      .then(() => this.refreshForgeTemplates())
      .catch((err) => console.error("UIX Forge: Error running deferred forge template refresh:", err));
  }

  refreshForgeTemplates() {
    this._initializationFailed = false;
    if (this._refreshForgeTemplatesInFlight) {
      this._refreshForgeTemplatesPending = true;
      this.invalidateTemplates();
      return;
    }
    const templateGeneration = this.invalidateTemplates();
    const { refreshOperation, cancelled } = this.beginTemplateRefresh();
    try {
      const resolved = this._resolveFoundry({ ...this.config });
      if (!resolved) {
        this.cancelTemplateRefresh();
        this._refreshForgeTemplatesInFlight = false;
        return;
      }
      this._resolvedUix = resolved.forge?.uix;
      this._setResolvedLayeredState(resolved);
      const forgeConfig = { ...resolved.forge };
      this._macros = forgeConfig.macros;
      this._billets = forgeConfig.billets;
      this._templateNestingOpen = forgeConfig.template_nesting ? forgeConfig.template_nesting.slice(0, 2) : UIX_FORGE_NESTED_TEMPLATE_OPEN;
      this._templateNestingClose = forgeConfig.template_nesting ? forgeConfig.template_nesting.slice(2) : UIX_FORGE_NESTED_TEMPLATE_CLOSE;
      const nestedTemplateOpen = this._templateNestingPairs().map(({ open }) => open);
      this._forgeConfig.nestedTemplateOpen = nestedTemplateOpen;
      this._forgedElementConfig.nestedTemplateOpen = nestedTemplateOpen;
      this._layeredOverridesConfig.nestedTemplateOpen = nestedTemplateOpen;
      delete forgeConfig.type;
      delete forgeConfig.mold;
      delete forgeConfig.macros;
      delete forgeConfig.billets;
      delete forgeConfig.show_error;
      delete forgeConfig.delayed_hass;
      delete forgeConfig.template_nesting;
      delete forgeConfig.uix;
      this.forgeConfig = forgeConfig;
      const elementConfig = { ...resolved.element };
      if (!this._layeredMode) {
        if (elementConfig.state_color !== undefined && elementConfig.color === undefined) {
          elementConfig.color = elementConfig.state_color === true ? "state" : elementConfig.state_color === false ? "none" : undefined;
          delete elementConfig.state_color;
        }
        if ((this.config.color !== undefined || this.config.state_color !== undefined) && !elementConfig.color) {
          const configStateColorMigrated: string = this.config.state_color === true ? "state" : this.config.state_color === false ? "none" : undefined;
          elementConfig.color = this.config.color ?? configStateColorMigrated;
        }
        if (this.config?.entities !== undefined) {
          elementConfig.entities = [...this.config.entities, ...(elementConfig.entities ?? [])];
        }
        this._applyBlankElementType(elementConfig, forgeConfig);
      }
      if (this._layeredMode) {
        this._layeredElementBaseConfig = _cloneConfigValue(resolved.elementBase);
        this._setLayeredOverrides(this._layeredElementOverlaySource);
      } else {
        this._clearLayeredConfig();
        this.forgedElementConfig = elementConfig;
      }
      const elementConfigBuilder = this._layeredMode ? this._layeredOverridesConfig : this._forgedElementConfig;
      const templatesBound = this.bindForgeAndElementTemplates(elementConfigBuilder, templateGeneration);
      void Promise.race([
        templatesBound.then(() => true),
        cancelled.then(() => false),
      ]).then((templatesReady) => {
        if (!templatesReady || !this.isTemplateGenerationCurrent(templateGeneration)) return;
        this.templatesReady = true;
        this.refreshForge([]);
      }, (err) => {
        if (!this.isTemplateGenerationCurrent(templateGeneration)) return;
        console.error("UIX Forge: Error refreshing forge templates:", err);
        this._initializationFailed = true;
        this._mold.refresh(["hidden"]);
      }).then(() => this.completeTemplateRefresh(refreshOperation));
    } catch (err) {
      this.cancelTemplateRefresh();
      this._refreshForgeTemplatesInFlight = false;
      this._initializationFailed = true;
      this._mold?.refresh(["hidden"]);
      throw err;
    }
  }

  refreshForge(path: UixForgeConfigPath) {
    // setConfig() defers until the UIX coordinator is ready, so the mold may not exist
    // yet when Lit first updates (e.g. preview set by Home Assistant). The full refresh
    // after the config is applied covers what is skipped here.
    if (!this._mold) return;
    let priorQueryOnlyResults: string | undefined;
    let priorQueryOnlyResultsFailed = false;
    if (path.includes("sparks")) {
      try {
        priorQueryOnlyResults = this._sparkController.queryOnlyEntityResultsSignature();
      } catch (_error) {
        // A source template may temporarily have produced an invalid query.
        // Do not let that retained configuration prevent its replacement.
        priorQueryOnlyResultsFailed = true;
      }
    }
    const hasTransforms = this._sparkController.setConfig(this.forgeConfig.sparks);
    if (path.includes("sparks")) {
      let queryOnlyResultsChanged = false;
      try {
        const currentQueryOnlyResults = this._sparkController.queryOnlyEntityResultsSignature();
        queryOnlyResultsChanged = priorQueryOnlyResultsFailed || priorQueryOnlyResults !== currentQueryOnlyResults;
      } catch (_error) {
        // The configuration was installed successfully but its transform is
        // invalid. Continue to refresh below so forgedElementConfig() routes
        // the failure through the mold-appropriate visible error target.
      }
      // A source template can change the IDs exposed as uixForge.entities.
      // Rebind consumers only after the source is fully resolved; source
      // bindings themselves defer their initial callback to avoid evaluating
      // templateVariables while a subscription is being established.
      if (queryOnlyResultsChanged && this.templatesReady && this.hasQueryOnlyEntityTemplateReference()) {
        this.refreshForgeTemplates();
        return;
      }
      // Both configuration-transform phases change the target's config. This
      // must reconfigure the target itself (not merely refresh the mold), and
      // must also run when the final Spark was removed so its original config
      // is restored.
      if (hasTransforms) this.refreshForgedElement([]);
    } else {
      this._mold.refresh(path);
    }
    const stylingConfig = this._layeredMode
      ? this._templateConfig()
      : { ...this._templateConfig(), element: this.forgedElementConfig };
    apply_uix(
      (this as any),
      this._mold.type.split("_").join("-"),
      this._mergeForgeUix(this._resolvedUix),
      { config: 
        { 
          ...stylingConfig,
          entity: this.config?.entity,
          forge: this.forgeConfig, 
        }, 
        uixForge: this._sparkController.templateVariables(),
        ...this._mold.templateVariables() 
      },
      true,
      "type-custom-uix-forge"
    );
  }

  refreshForgedElement(path?: UixForgeConfigPath) {
    if (!this.forgedElement) return;
    if (!this.templatesReady) return;
    this._sparkController.beforeForgedElementRefresh();
    if (this._mold.isCard()) {
      this.forgedElement.config = this.forgedElementConfig;
      this._delayedHass && (this.forgedElement.hass = undefined);
      (this.forgedElement as HuiCard).load();
      this._delayedHass && (this.forgedElement.hass = this.hass);
      this.refreshForge(["hidden"]);
      this.refreshForge(["grid_options"]);
    }
    if (this._mold.isBadge()) {
      this.forgedElement.config = this._builtInBlankBadgeConfig();
      !this._delayedHass && (this.forgedElement.hass = this.hass);
      (this.forgedElement as HuiBadge).load();
      this._delayedHass && (this.forgedElement.hass = this.hass);
      this.refreshForge(["hidden"]);
    }
    if (this._mold.isRow()) {
      const templateGeneration = this._templateGeneration;
      const forgedElement = this.forgedElement;
      this._mold.cardHelpers().then((helpers) => {
        if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement !== forgedElement) return;
        const newElement = helpers.createRowElement(this.forgedElementConfig);
        newElement.hass = this.hass;
        newElement.preview = this._mold.isPreview();
        forgedElement.updateComplete.then(() => {
          if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement !== forgedElement) return;
          forgedElement.replaceWith(newElement);
          this.forgedElement = newElement;
          this.refreshForge(["hidden"]);
        });
      });

    }
    if (this._mold.isSection()) {
      this.forgedElement.config = this.forgedElementConfig;
      this.refreshForge(["hidden"]);
    }
    if (this._mold.isPictureElement()) {
      const templateGeneration = this._templateGeneration;
      const config = {
        type: "conditional",
        conditions: [
          {
            condition: "screen",
            media_query: `(max-width: ${this.hidden ? 0 : 99999}px)`
          }
        ],
        elements: [
          {
            ...this.forgedElementConfig,
          }
        ]
      };
      this._mold.cardHelpers().then((helpers) => {
        if (!this.canRenderTemplateGeneration(templateGeneration)) return;
        this.forgedElement = helpers.createHuiElement(config);
        this.forgedElement.hass = this.hass;
        this.forgedElement.preview = this._mold.isPreview();
        this.style.setProperty("position", "static");
        this.style.setProperty("transform", "none");
        void this._mold.callAuxiliaryFunction("setupNearestRoutedTypeDelegation");
      });
    }
    if (this._mold.isFooter()) {
      (this.forgedElement.config as any) = { card: this.forgedElementConfig, max_width: this.forgeConfig.max_width ?? "600" };
      this.forgedElement.hass = this.hass;
      this.refreshForge(["hidden"]);
    }
    if (this._mold.isCardFeature()) {
      const cardFeature = this.forgedElement as HuiCardFeature;
      cardFeature._element = undefined;
      cardFeature.feature = this.forgedElementConfig;
      cardFeature.hass = this.hass;
      cardFeature.color = this.color;
      cardFeature.position = this.position;
      cardFeature.context = this.context;
      this.refreshForge(["hidden"]);
    }
  }

  // A lazy card or badge may rebuild after Spark target retries have ended.
  // Capture also sees nested wrappers whose parent stops bubbling the event.
  private _onForgedWrapperUpdated = (event: Event) => {
    const source = event.composedPath()[0] as Element | undefined;
    if (!this.isConnected || !this.templatesReady || event.currentTarget !== this.forgedElement) return;
    if (source?.localName !== "hui-card" && source?.localName !== "hui-badge") return;
    this._sparkController.updated(new Map());
  };

  private forgeElement() {
    if (this.forgedElement) return;
    if (!this.templatesReady) return;
    // A Card or Badge Forge with no element type automatically uses its
    // built-in blank element. Its injected type belongs only to the forged
    // runtime configuration and is never written to dashboard configuration.
    if (this._mold.isCard()) {
      this.forgedElement = document.createElement("hui-card") as LovelaceElement;
      this.forgedElement.addEventListener("card-updated", this._onForgedWrapperUpdated, { capture: true });
      this.forgedElement.addEventListener("badge-updated", this._onForgedWrapperUpdated, { capture: true });
      this.forgedElement.config = this.forgedElementConfig;
      !this._delayedHass && (this.forgedElement.hass = this.hass);
      this.forgedElement.preview = this._mold.isPreview();
      this.forgedElement.layout = this.layout;
      (this.forgedElement as HuiCard).load();
      this._delayedHass && (this.forgedElement.hass = this.hass);
      return;
    }
    if (this._mold.isBadge()) {
      this.forgedElement = document.createElement("hui-badge") as LovelaceElement;
      this.forgedElement.addEventListener("card-updated", this._onForgedWrapperUpdated, { capture: true });
      this.forgedElement.addEventListener("badge-updated", this._onForgedWrapperUpdated, { capture: true });
      this.forgedElement.config = this._builtInBlankBadgeConfig();
      !this._delayedHass && (this.forgedElement.hass = this.hass);
      this.forgedElement.preview = this._mold.isPreview();
      (this.forgedElement as HuiBadge).load();
      this._delayedHass && (this.forgedElement.hass = this.hass);
      return;
    }
    if (this._mold.isRow()) {
      const templateGeneration = this._templateGeneration;
      this._mold.cardHelpers().then((helpers) => {
        if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement) return;
        this.forgedElement = helpers.createRowElement(this.forgedElementConfig);
        this.forgedElement.hass = this.hass;
        this.forgedElement.preview = this._mold.isPreview();  
      });

      return;
    }
    if (this._mold.isSection()) {
      const templateGeneration = this._templateGeneration;
      (this.parentElement as any)._updateVisibility = () => {}
      getLovelaceRoot(document).then((root) => {
        if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement || !root) {
          return;
        }
        const view = root._viewRoot?.querySelector("hui-view");
        if (view && view._sections) {
          this.forgedElement = view.createSectionElement?.(this.forgedElementConfig);
        }
        this.refreshForge(["hidden"]);
      });
      return;
    }
    if (this._mold.isPictureElement()) {
      const templateGeneration = this._templateGeneration;
      const config = {
        type: "conditional",
        conditions: [
          {
            condition: "screen",
            media_query: `(max-width: ${this.hidden ? 0 : 99999}px)`
          }
        ],
        elements: [
          {
            ...this.forgedElementConfig,
          }
        ]
      };
      this._mold.cardHelpers().then((helpers) => {
        if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement) return;
        this.forgedElement = helpers.createHuiElement(config);
        this.forgedElement.hass = this.hass;
        this.forgedElement.preview = this._mold.isPreview();
        this.style.setProperty("position", "static");
        this.style.setProperty("transform", "none");
        this._mold.callAuxiliaryFunction("setupNearestRoutedTypeDelegation");
      });
      return;
    }
    if (this._mold.isFooter()) {
      const templateGeneration = this._templateGeneration;
      // Create a dummy hui-view to load sections view which loads hui-view-footer, 
      // which is needed to forge the footer element even if not used in a view with a footer. 
      // The dummy view is hidden and not added to the DOM if hui-view-footer is already defined, 
      // otherwise it is added to the DOM until hui-view-footer is defined and then removed.
      if (!window.customElements.get("hui-view-footer") && !this._view) {
        this._view = document.createElement("hui-view") as LovelaceElement;
        (this._view as any).index = 0;
        this._view.lovelace = { config: { views: [{ type: "sections", sections: [] }] } };
        this._view.hass = this.hass;
        this._view.style.setProperty("display", "none");
        document.body.appendChild(this._view);
      }
      const view = this._view;
      window.customElements.whenDefined("hui-view-footer").then(() => {
        if (view && document.body.contains(view)) {
          document.body.removeChild(view);
        }
        if (this._view === view) {
          this._view = undefined;
        }
        if (!this.canRenderTemplateGeneration(templateGeneration) || this.forgedElement) return;
        this.forgedElement = document.createElement("hui-view-footer") as LovelaceElement;
        (this.forgedElement.config as any) = { card: this.forgedElementConfig, max_width: this.forgeConfig.max_width ?? "600" };
        this.forgedElement.hass = this.hass;
        this.forgedElement.lovelace = { editMode: false };
        this.refreshForge(["hidden"]);
      });
      return;
    }
    if (this._mold.isCardFeature()) {
      this.forgedElement = document.createElement("hui-card-feature") as LovelaceElement;
      (this.forgedElement as HuiCardFeature).feature = this.forgedElementConfig;
      (this.forgedElement as HuiCardFeature).hass = this.hass;
      (this.forgedElement as HuiCardFeature).color = this.color;
      (this.forgedElement as HuiCardFeature).position = this.position;
      (this.forgedElement as HuiCardFeature).context = this.context;
      this.refreshForge(["hidden"]);
      return;
    }
  }

  private hiddenByConfig() {
    if (this.forgeConfig.hidden !== undefined) {
      if (typeof this.forgeConfig.hidden === "boolean") {
        return this.forgeConfig.hidden;
      } else if (this.forgeConfig.hidden === "") {
        return true;
      }
    }
    return false;
  }

  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    if (!this.config) return false;
    return true;
  }

  protected willUpdate(_changedProperties: PropertyValues): void {
    if (!this.forgedElement && this.templatesReady) {
      this.forgeElement();
    }
  }

  protected updated(_changedProperties: PropertyValues): void {
    if (_changedProperties.has("hass")) {
      this.forgedElement && (this.forgedElement.hass = this.hass);
      this._sparkController.hassChanged(_changedProperties.get("hass"), this.hass);
    }
    if (_changedProperties.has("preview")) {
      this.forgedElement && (this.forgedElement.preview = this.preview);
      if (!this.preview || this._mold?.isPictureElement()) {
        this.refreshForge(["hidden"]);
      }
      if (this.preview && this._mold?.isFooter()) {
        this.refreshForge(["hidden"]);
      }
      if (this.preview && this._mold?.isSection()) {
        this.refreshForge(["hidden"]);
      }
    }
    if (_changedProperties.has("lovelace") && this._mold?.isSection()) {
      if (this.forgedElement) {
        // Force lovelace of forged section to be in non-editable mode
        // A section in non-editable mode does not need anything else in lovelace
        const lovelace = { editMode: false };
        this.forgedElement.lovelace = lovelace;
        this.forgedElement.updateComplete?.then(() => {
          if (this.lovelace?.editMode) {
            this.forgedElement._layoutElement?.style.setProperty("border", "2px dashed #CE3226");
            this.forgedElement._layoutElement?.style.setProperty("border-radius", "var(--ha-card-border-radius, var(--ha-border-radius-lg))");
            this.forgedElement._layoutElement?.style.setProperty("padding", "2px");
          } else {
            this.forgedElement._layoutElement?.style.removeProperty("border");
            this.forgedElement._layoutElement?.style.removeProperty("border-radius");
            this.forgedElement._layoutElement?.style.removeProperty("padding");
          }
        });
      }
    }
    if (_changedProperties.has("layout")) {
      this.forgedElement && (this.forgedElement.layout = this.layout);
    }
    if (_changedProperties.has("templatesReady")) {
      this.refreshForgedElement([]);
    }
    if (this._mold?.isCardFeature()) {
      if (
        _changedProperties.has("context") ||
        _changedProperties.has("color") ||
        _changedProperties.has("position")
      ) {
        this.refreshForgeTemplates();
      }
      if (this._mold?.isPreview()) {
        this.refreshForgedElement(["hidden"]);
      }
    }
    this._sparkController.updated(_changedProperties);
  }

  protected render() {
    if (this.isSkeletonLoading && !this.forgedElement) {
      if (["badge", "card_as_badge", "row_as_badge"].includes(this._mold.type)) {
        return html`
          <div class="forge-loading-badge" data-skeleton="none"></div>
          <style>
            :host { display: inline-block; }
            .forge-loading-badge {
              width: calc(var(--ha-badge-size, 36px) * 3);
              height: var(--ha-badge-size, 36px);
            }
          </style>
        `;
      }
      return html`
        <div class="forge-loading" data-skeleton="none"></div>
        <style>
          :host { display: block; height: 100%; }
          .forge-loading {
            width: 100%;
            height: 100%;
            min-height: var(--row-height, var(--ha-section-grid-row-height, 56px));
          }
        </style>
      `;
    }
    return this.forgedElement ? 
      html`
      ${this.forgedElement}
      ${this._mold.hasStyle() ? html`<style>${this._mold.style()}</style>` : nothing}
      ` 
      : nothing;
  }
}

window.addEventListener("uix-bootstrap", async (ev: Event) => {
  ev.stopPropagation();
  if (!customElements.get(UIX_FORGE_TYPE)) {
    customElements.define(UIX_FORGE_TYPE, UixForge);
  }

  const customCards = ((window as any).customCards = (window as any).customCards || []);
  if (!customCards.some((card) => card.type === UIX_FORGE_TYPE)) {
    customCards.push({
      type: "uix-forge",
      name: "UIX Forge",
      preview: true,
      description: "UIX Forge allows you to forge templates into Home Assistant lovelace element configurations. Add Sparks to to get even more customisation",
    });
  }
  const customBadges = ((window as any).customBadges = (window as any).customBadges || []);
  if (!customBadges.some((badge) => badge.type === UIX_FORGE_TYPE)) {
    customBadges.push({
      type: UIX_FORGE_TYPE,
      name: "UIX Forge",
      preview: true,
      description: "UIX Forge allows you to forge templates into Home Assistant lovelace element configurations. Add Sparks to to get even more customisation",
    });
  }
  while (customElements.get("home-assistant") === undefined)
    await new Promise((resolve) => window.setTimeout(resolve, 100));

  if (!customElements.get("uix-forge")) {
    customElements.define("uix-forge", UixForge);
  }
});

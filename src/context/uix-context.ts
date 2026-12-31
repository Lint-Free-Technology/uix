import { ContextProvider, ContextEvent, createContext } from "@lit/context";
import type { Uix } from "../uix";
import { get_theme_context } from "../helpers/themes";
import { matchesHostElementPath, selectTree, splitPath } from "../helpers/selecttree";
import { patch_getter } from "../helpers/patch_function";

type EntityNameItem = {
  type: "floor" | "area" | "parent_device" | "device" | "entity" | "text";
  text?: string;
};

type EntityNameOptions = {
  separator?: string;
};

type EntityNameRequest = "default" | EntityNameItem[];

type EntityNameUse = {
  items: EntityNameItem[];
  options?: EntityNameOptions;
};

type EntityNameRule = {
  request: EntityNameRequest;
  use: EntityNameUse;
};

type RelativeTimeRequest = "default" | "long" | "short";
type RelativeTimeRule = { request: RelativeTimeRequest; use: "long" | "short" };

type CompiledContext = {
  debug?: boolean;
  relativeTimeRules?: RelativeTimeRule[];
  hasEntityName: boolean;
  entityNameRules: EntityNameRule[];
};

type UixContextScope = {
  direct?: CompiledContext;
  directOwnerType?: string;
  theme?: CompiledContext;
  themeAnchor?: string;
  themeBindingIndex?: number;
  facadeInstalled?: boolean;
  debugMatches?: Set<string>;
  formattersProvider?: ContextProvider<any>;
  formattersConsumer?: { hostConnected: () => void; hostDisconnected: () => void };
  upstreamCallback?: (value: Record<string, unknown>, unsubscribe?: () => void) => void;
  inheritedFormatters?: Record<string, unknown>;
  formattersCache?: {
    functions: unknown[];
    scopes: UixContextScope[];
    value: Record<string, unknown>;
  };
};

const ENTITY_NAME_TYPES = new Set(["floor", "area", "parent_device", "device", "entity"]);
// Home Assistant creates this context with the same stable string key.
const FORMATTERS_CONTEXT = createContext<Record<string, unknown>>("hassFormatters");
const contextScopes = new WeakMap<HTMLElement, UixContextScope>();
const themeContextVersions = new WeakMap<Uix, number>();
const themeContextOwners = new WeakMap<HTMLElement, Map<Uix, SelectedThemeContext>>();
const themeContextTargets = new WeakMap<Uix, Set<HTMLElement>>();
const themeContextHosts = new WeakMap<Uix, HTMLElement>();
const themeContextObservers = new WeakMap<Uix, { update: (bindings: any[]) => void; stop: () => void }>();
const facadeInfo = new WeakMap<object, { base: any; scopes: UixContextScope[] }>();
const facadeInfoKey = Symbol("uixHassFacade");
const facadeCache = new WeakMap<object, WeakMap<UixContextScope, any>>();

function contextError(message: string, value?: unknown): void {
  console.error(`UIX context: ${message}`, value);
}

function isRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeEntityNameItems(value: unknown, label: string): EntityNameItem[] | undefined {
  if (!Array.isArray(value)) {
    contextError(`${label} must be a list.`, value);
    return undefined;
  }

  const items: EntityNameItem[] = [];
  for (const item of value) {
    if (typeof item === "string") {
      if (!ENTITY_NAME_TYPES.has(item)) {
        contextError(`${label} contains unknown entity-name type "${item}".`, value);
        return undefined;
      }
      items.push({ type: item as EntityNameItem["type"] });
      continue;
    }

    if (!isRecord(item) || typeof item.type !== "string") {
      contextError(`${label} items must be name types or { type: ... } objects.`, value);
      return undefined;
    }

    if (item.type === "text") {
      if (typeof item.text !== "string") {
        contextError(`${label} text items require a string text value.`, value);
        return undefined;
      }
      items.push({ type: "text", text: item.text });
      continue;
    }

    if (!ENTITY_NAME_TYPES.has(item.type)) {
      contextError(`${label} contains unknown entity-name type "${item.type}".`, value);
      return undefined;
    }
    items.push({ type: item.type as EntityNameItem["type"] });
  }
  return items;
}

function normalizeEntityNameUse(value: unknown, label: string): EntityNameUse | undefined {
  if (Array.isArray(value)) {
    const items = normalizeEntityNameItems(value, label);
    return items ? { items } : undefined;
  }
  if (!isRecord(value)) {
    contextError(`${label} must be a list or an object with items.`, value);
    return undefined;
  }

  const items = normalizeEntityNameItems(value.items, `${label}.items`);
  if (!items) return undefined;
  if (value.options !== undefined && (!isRecord(value.options) || (value.options.separator !== undefined && typeof value.options.separator !== "string"))) {
    contextError(`${label}.options only supports a string separator.`, value);
    return undefined;
  }
  return {
    items,
    options: value.options ? { separator: value.options.separator } : undefined,
  };
}

function compileContext(value: unknown): CompiledContext | undefined {
  if (!isRecord(value)) {
    contextError("A context definition must be a mapping.", value);
    return undefined;
  }

  if (value.debug !== undefined && typeof value.debug !== "boolean") {
    contextError("context.debug must be true or false.", value.debug);
    return undefined;
  }

  const debug = value.debug;
  let relativeTimeRules: RelativeTimeRule[] | undefined;
  if (value.relative_time !== undefined) {
    if (!isRecord(value.relative_time) || !Array.isArray(value.relative_time.rules)) {
      contextError("relative_time requires a rules list.", value.relative_time);
      return undefined;
    }
    relativeTimeRules = [];
    for (const rule of value.relative_time.rules) {
      if (!isRecord(rule) || (rule.use !== "long" && rule.use !== "short")) {
        contextError("Each relative_time rule requires a long or short use value.", rule);
        continue;
      }
      const conditions = Array.isArray(rule.when) ? rule.when : [rule.when];
      if (!conditions.length) {
        contextError("Each relative_time rule requires at least one when mapping.", rule);
        continue;
      }
      for (const when of conditions) {
        if (!isRecord(when) || !["default", "long", "short"].includes(when.request)) {
          contextError("relative_time when.request must be default, long, or short.", when);
          continue;
        }
        relativeTimeRules.push({ request: when.request, use: rule.use });
      }
    }
  }
  const entityName = value.entity_name;
  if (entityName === undefined) return { debug, relativeTimeRules, hasEntityName: false, entityNameRules: [] };
  if (!isRecord(entityName) || !Array.isArray(entityName.rules)) {
    contextError("entity_name requires a rules list.", entityName);
    return undefined;
  }

  const rules: EntityNameRule[] = [];
  for (const rule of entityName.rules) {
    if (!isRecord(rule) || rule.when === undefined) {
      contextError("Each entity_name rule requires a when mapping or list of mappings.", rule);
      continue;
    }
    const use = normalizeEntityNameUse(rule.use, "entity_name.rules[].use");
    if (!use) continue;

    const conditions = Array.isArray(rule.when) ? rule.when : [rule.when];
    if (!conditions.length) {
      contextError("Each entity_name rule requires at least one when mapping.", rule);
      continue;
    }
    for (const when of conditions) {
      if (!isRecord(when)) {
        contextError("Each entity_name when entry must be a mapping.", when);
        continue;
      }
      const rawRequest = when.request;
      const request = rawRequest === "default"
        ? "default"
        : normalizeEntityNameItems(rawRequest, "entity_name.rules[].when.request");
      if (!request) continue;
      rules.push({ request, use });
    }
  }
  return { debug, relativeTimeRules, hasEntityName: true, entityNameRules: rules };
}

function getScope(host: HTMLElement): UixContextScope {
  let scope = contextScopes.get(host);
  if (!scope) {
    scope = {};
    contextScopes.set(host, scope);
  }
  return scope;
}

function effectiveEntityNameRules(scope: UixContextScope): EntityNameRule[] {
  if (scope.direct?.hasEntityName) return scope.direct.entityNameRules;
  if (scope.theme?.hasEntityName) return scope.theme.entityNameRules;
  return [];
}

function scopeHasRules(scope: UixContextScope): boolean {
  return effectiveEntityNameRules(scope).length > 0;
}

function contextDebugEnabled(scope: UixContextScope): boolean {
  return scope.direct?.debug ?? scope.theme?.debug ?? false;
}

function sameEntityNameItems(a: EntityNameItem[], b: EntityNameItem[]): boolean {
  return a.length === b.length && a.every((item, index) => item.type === b[index].type && item.text === b[index].text);
}

function matchesEntityNameRequest(request: EntityNameRequest, name: unknown): boolean {
  if (request === "default") return name === undefined || name === null;
  if (typeof name === "string" || name === undefined || name === null) return false;
  const current = Array.isArray(name) ? name : [name];
  const items = normalizeEntityNameItems(current, "formatEntityName request");
  return !!items && sameEntityNameItems(request, items);
}

function formatItems(items: EntityNameItem[]): string {
  return `[${items.map((item) => item.type === "text" ? `text:${JSON.stringify(item.text)}` : item.type).join(", ")}]`;
}

function traceContextMatch(scope: UixContextScope, stateObj: unknown, request: unknown, rule: EntityNameRule, ruleIndex: number, result: unknown): void {
  if (!contextDebugEnabled(scope)) return;
  const entityId = isRecord(stateObj) && typeof stateObj.entity_id === "string" ? stateObj.entity_id : "unknown entity";
  const requestText = request == null ? "default" : Array.isArray(request) ? formatItems(request as EntityNameItem[]) : String(request);
  const key = `${entityId}|${requestText}|${ruleIndex}`;
  scope.debugMatches ??= new Set();
  if (scope.debugMatches.has(key)) return;
  scope.debugMatches.add(key);
  console.groupCollapsed(`UIX context: entity-name rule matched for ${entityId}`);
  console.log("Request:", requestText);
  console.log("Use:", formatItems(rule.use.items));
  console.log("Result:", result);
  console.log("Scope:", scope);
  console.groupEnd();
}

type EntityNameTransform = {
  name: unknown;
  options: unknown;
  matched?: { scope: UixContextScope; rule: EntityNameRule; ruleIndex: number };
};

function transformEntityName(scopes: UixContextScope[], stateObj: unknown, name: unknown, options: unknown): EntityNameTransform {
  for (let scopeIndex = scopes.length - 1; scopeIndex >= 0; scopeIndex--) {
    for (const [ruleIndex, rule] of effectiveEntityNameRules(scopes[scopeIndex]).entries()) {
      if (!matchesEntityNameRequest(rule.request, name)) continue;
      return {
        name: rule.use.items,
        options: rule.use.options ? { ...(isRecord(options) ? options : {}), ...rule.use.options } : options,
        matched: { scope: scopes[scopeIndex], rule, ruleIndex },
      };
    }
  }
  return { name, options };
}

function formatContextEntityName(base: any, scopes: UixContextScope[], stateObj: unknown, name: unknown, options: unknown): string {
  const transformed = transformEntityName(scopes, stateObj, name, options);
  const result = base.formatEntityName(stateObj, transformed.name, transformed.options);
  if (transformed.matched) {
    traceContextMatch(
      transformed.matched.scope,
      stateObj,
      name,
      transformed.matched.rule,
      transformed.matched.ruleIndex,
      result
    );
  }
  return result;
}

function facadeFor(hass: any, scope: UixContextScope): any {
  if (!hass || typeof hass !== "object" || !scopeHasRules(scope)) return hass;

  const prior = facadeInfo.get(hass) ?? hass[facadeInfoKey];
  if (prior?.scopes.includes(scope)) return hass;

  let cached = facadeCache.get(hass)?.get(scope);
  if (cached) return cached;

  const base = prior?.base ?? hass;
  const scopes = [...(prior?.scopes ?? []), scope];
  // HA copies own descriptors when handing hass to legacy rows. Materialize
  // inherited properties too, without evaluating lazy getters along the way.
  const descriptors: PropertyDescriptorMap = {};
  for (let source = hass; source && source !== Object.prototype; source = Object.getPrototypeOf(source)) {
    for (const key of Reflect.ownKeys(source)) {
      if (key !== "constructor" && !Object.prototype.hasOwnProperty.call(descriptors, key)) {
        Object.defineProperty(descriptors, key, { value: Object.getOwnPropertyDescriptor(source, key), enumerable: true, configurable: true });
      }
    }
  }
  Object.defineProperty(descriptors, "formatEntityName", {
    value: {
      configurable: true,
      enumerable: true,
      writable: true,
      value: (stateObj: unknown, name?: unknown, options?: unknown) => formatContextEntityName(base, scopes, stateObj, name, options),
    },
    enumerable: true,
    configurable: true,
  });
  Object.defineProperty(descriptors, facadeInfoKey, {
    value: { configurable: true, value: { base, scopes } },
    enumerable: true,
    configurable: true,
  });
  const facade = Object.create(Object.getPrototypeOf(hass), descriptors);

  facadeInfo.set(facade, { base, scopes });
  let byScope = facadeCache.get(hass);
  if (!byScope) {
    byScope = new WeakMap<UixContextScope, any>();
    facadeCache.set(hass, byScope);
  }
  byScope.set(scope, facade);
  return facade;
}

function sameScopes(a: UixContextScope[], b: UixContextScope[]): boolean {
  return a.length === b.length && a.every((scope, index) => scope === b[index]);
}

function formattersFor(hass: any, scope: UixContextScope): Record<string, unknown> | undefined {
  if (!hass || typeof hass !== "object") return undefined;

  const prior = facadeInfo.get(hass) ?? hass[facadeInfoKey];
  const base = prior?.base ?? hass;
  const scopes = prior?.scopes.includes(scope)
    ? prior.scopes
    : [...(prior?.scopes ?? []), scope];
  const functions = [
    base.formatEntityState,
    base.formatEntityStateToParts,
    base.formatEntityAttributeValue,
    base.formatEntityAttributeValueToParts,
    base.formatEntityAttributeName,
    base.formatEntityName,
  ];
  const cached = scope.formattersCache;
  if (cached && sameScopes(cached.scopes, scopes) && cached.functions.every((value, index) => value === functions[index])) {
    return cached.value;
  }

  const value = {
    formatEntityState: base.formatEntityState,
    formatEntityStateToParts: base.formatEntityStateToParts,
    formatEntityAttributeValue: base.formatEntityAttributeValue,
    formatEntityAttributeValueToParts: base.formatEntityAttributeValueToParts,
    formatEntityAttributeName: base.formatEntityAttributeName,
    formatEntityName: (stateObj: unknown, name?: unknown, options?: unknown) => {
      return formatContextEntityName(base, scopes, stateObj, name, options);
    },
  };
  // Preserve the underlying formatter and the full scope chain for nested
  // context-only hosts, so the closest matching rule wins exactly once.
  facadeInfo.set(value, { base, scopes });
  scope.formattersCache = { functions, scopes, value };
  return value;
}

function updateFormattersContext(host: HTMLElement, scope: UixContextScope, hass: unknown, force = false): void {
  const value = formattersFor(hass, scope);
  if (!value) return;
  if (!scope.formattersProvider) {
    scope.formattersProvider = new ContextProvider(host as any, {
      context: FORMATTERS_CONTEXT,
      initialValue: value,
    });
    // A context-only HA card can consume formatters on the same host. Lit's
    // provider deliberately skips self-requests, so serve those requests here,
    // excluding our own upstream consumer to avoid a subscription cycle.
    host.addEventListener("context-request", (event: any) => {
      if (event.context !== FORMATTERS_CONTEXT || event.contextTarget !== host ||
          event.callback === scope.upstreamCallback) return;
      event.stopPropagation();
      scope.formattersProvider?.addCallback(event.callback, host, event.subscribe);
    });
    // Repeat the announcement after installing the self-consumer handler, so
    // already connected consumers on this host re-request the scoped value.
    if (host.isConnected) scope.formattersProvider.hostConnected();
    return;
  }
  scope.formattersProvider.setValue(value, force);
}

function findPropertyDescriptor(object: object, property: string): PropertyDescriptor | undefined {
  let prototype: any = object;
  while (prototype) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, property);
    if (descriptor) return descriptor;
    prototype = Object.getPrototypeOf(prototype);
  }
  return undefined;
}

function installHassFacade(host: HTMLElement, scope: UixContextScope): void {
  if (scope.facadeInstalled || !scopeHasRules(scope)) return;
  const descriptor = findPropertyDescriptor(host, "hass");
  if (!descriptor?.set) return;

  // Several HA elements, including hui-entities-card, intentionally expose
  // hass as a setter only and retain its value in _hass. Preserve that shape
  // while supplying a getter for UIX's own context refreshes.
  let currentHass = descriptor.get
    ? descriptor.get.call(host)
    : (host as any)._hass;
  const get = () => currentHass;
  const set = descriptor.set.bind(host);
  Object.defineProperty(host, "hass", {
    configurable: true,
    enumerable: descriptor.enumerable ?? true,
    get,
    set(value) {
      const scopedHass = facadeFor(value, scope);
      currentHass = scopedHass;
      set(scopedHass);
      updateFormattersContext(host, scope, scopedHass);
    },
  });
  scope.facadeInstalled = true;
  (host as any).hass = get();
}

// Context-only HA elements no longer have a hass setter to wrap. Consume the
// nearest parent formatter context and publish a scoped version on the host.
// ContextProvider ignores requests originating on its own host, preventing a
// consumer/provider cycle and allowing the normal Lit lifecycle to reconnect.
function updateScopeFormatters(host: HTMLElement, scope: UixContextScope): void {
  if (scope.facadeInstalled) {
    updateFormattersContext(host, scope, (host as any).hass, true);
    return;
  }
  if (!scope.formattersConsumer && scopeHasRules(scope) && typeof (host as any).addController === "function") {
    let unsubscribe: (() => void) | undefined;
    scope.upstreamCallback = (value, nextUnsubscribe) => {
      if (unsubscribe && unsubscribe !== nextUnsubscribe) unsubscribe();
      unsubscribe = nextUnsubscribe;
      scope.inheritedFormatters = value;
      // Provider announcement can reparent subscriptions synchronously.
      // Publish after the consumer has recorded its upstream disposer.
      queueMicrotask(() => {
        if (scope.inheritedFormatters) updateFormattersContext(host, scope, scope.inheritedFormatters, true);
      });
    };
    scope.formattersConsumer = {
      hostConnected: () => host.dispatchEvent(new ContextEvent(
        FORMATTERS_CONTEXT, host, scope.upstreamCallback!, true,
      )),
      hostDisconnected: () => {
        unsubscribe?.();
        unsubscribe = undefined;
      },
    };
    (host as any).addController(scope.formattersConsumer);
  } else if (scope.inheritedFormatters) {
    updateFormattersContext(host, scope, scope.inheritedFormatters, true);
  }
}

function composedParent(element: Element): Element | null {
  if (element.parentElement) return element.parentElement;
  const parent = element.parentNode;
  if (parent instanceof ShadowRoot) return parent.host;
  return null;
}

function effectiveRelativeTimeRules(scope: UixContextScope): RelativeTimeRule[] {
  return scope.direct?.relativeTimeRules ?? scope.theme?.relativeTimeRules ?? [];
}

function relativeTimeFor(element: Element, request: unknown): RelativeTimeRule | undefined {
  const visited = new Set<Element>();
  let candidate: Element | null = element;
  while (candidate && !visited.has(candidate)) {
    visited.add(candidate);
    const scope = contextScopes.get(candidate as HTMLElement);
    const rule = scope && effectiveRelativeTimeRules(scope).find((item) => item.request === request);
    if (rule) return rule;
    candidate = candidate.assignedSlot ?? composedParent(candidate);
  }
  return undefined;
}

// Home Assistant renders these timestamps directly rather than via hassFormatters.
void customElements.whenDefined("hui-timestamp-display").then(() => {
  const element = customElements.get("hui-timestamp-display");
  if (!patch_getter(element?.prototype, "_format", function (this: HTMLElement & { dateOnly?: boolean }, original: () => any) {
    const format = original();
    if (this.dateOnly) return format;
    if (format === "relative" || (isRecord(format) && format.type === "relative")) {
      const request = isRecord(format) ? format.style ?? "default" : "default";
      const rule = relativeTimeFor(this, request);
      if (rule) return { ...(isRecord(format) ? format : { type: "relative" }), style: rule.use };
    }
    return format;
  })) {
    contextError("Could not install relative-time context: timestamp format getter is unavailable.");
  }
});

function refreshRelativeTimes(host: HTMLElement): void {
  const visited = new Set<Element | ShadowRoot>();
  const visit = (root: Element | ShadowRoot) => {
    if (visited.has(root)) return;
    visited.add(root);
    if (root instanceof Element) {
      if (root.localName === "hui-timestamp-display") {
        const display = root as any;
        display._startInterval?.();
        display.requestUpdate?.();
      }
      if (root instanceof HTMLSlotElement) {
        for (const assigned of root.assignedElements()) visit(assigned);
      }
      if (root.shadowRoot) visit(root.shadowRoot);
    }
    for (const child of root.children) visit(child);
  };
  visit(host);
}

function matchesContextAnchor(host: HTMLElement, anchor: unknown): boolean {
  if (anchor === undefined) return true;
  if (typeof anchor !== "string" || !anchor.startsWith("&")) {
    contextError("A context anchor must be an & host/element selector.", anchor);
    return false;
  }

  const selector = anchor.slice(1).trim();
  if (!selector) {
    contextError("A context anchor must include a host/element selector.", anchor);
    return false;
  }

  const visited = new Set<Element>();
  let candidate: Element | null = host;
  while (candidate && !visited.has(candidate)) {
    visited.add(candidate);
    if (matchesHostElementPath(candidate, selector)) return true;
    candidate = composedParent(candidate);
  }
  return false;
}

type SelectedThemeContext = {
  context: CompiledContext;
  anchor?: string;
  bindingIndex: number;
};

async function selectThemeContexts(host: HTMLElement, uix: Uix, value: unknown): Promise<Map<HTMLElement, SelectedThemeContext>> {
  const selected = new Map<HTMLElement, SelectedThemeContext>();
  if (!Array.isArray(value)) {
    contextError("Theme context YAML must contain a list of anchor bindings.", value);
    return selected;
  }
  for (const [bindingIndex, binding] of value.entries()) {
    if (!isRecord(binding)) {
      contextError("Each theme context binding must be a mapping.", binding);
      continue;
    }
    const anchor = binding.anchor;
    if (anchor !== undefined && (typeof anchor !== "string" || !anchor.startsWith("&"))) {
      contextError("A context anchor must start with an & host/element selector.", anchor);
      continue;
    }
    const steps = typeof anchor === "string" ? splitPath(anchor).filter((step) => step.trim()) : [];
    let targets: HTMLElement[];
    if (steps.length <= 1) {
      targets = matchesContextAnchor(host, anchor) ? [host] : [];
    } else {
      const root = uix.parentNode;
      if (!(root instanceof Element || root instanceof ShadowRoot)) continue;
      const result = await selectTree(root, anchor, true);
      targets = Array.from(result ?? [], (item: Element | ShadowRoot) =>
        item instanceof ShadowRoot ? item.host : item
      ).filter((item): item is HTMLElement => item instanceof HTMLElement);
    }
    if (!targets.length) continue;
    const context = compileContext(binding);
    if (!context) continue;
    for (const target of targets) {
      if (!selected.has(target)) selected.set(target, { context, anchor, bindingIndex });
    }
  }
  return selected;
}

function describeContext(context: CompiledContext | undefined): Record<string, unknown> | undefined {
  if (!context) return undefined;
  return {
    debug: context.debug ?? false,
    relative_time: context.relativeTimeRules?.map((rule) => ({ when: { request: rule.request }, use: rule.use })),
    entity_name: context.hasEntityName
      ? {
          rules: context.entityNameRules.map((rule) => ({
            when: { request: rule.request === "default" ? "default" : formatItems(rule.request) },
            use: formatItems(rule.use.items),
            options: rule.use.options,
          })),
        }
      : undefined,
  };
}

function traceContextScope(host: HTMLElement, scope: UixContextScope, source: "direct" | "theme"): void {
  if (!contextDebugEnabled(scope)) return;
  console.groupCollapsed(`UIX context: ${source} scope applied to <${host.localName}>`);
  if (source === "theme") {
    console.log("Theme binding:", scope.themeBindingIndex);
    console.log("Anchor:", scope.themeAnchor ?? "(none)");
  }
  console.log("Effective entity-name rules:", effectiveEntityNameRules(scope));
  console.log("Effective relative-time rules:", effectiveRelativeTimeRules(scope));
  console.log("Scope host:", host);
  console.groupEnd();
}

type ContextScopeEntry = { host: HTMLElement; scope: UixContextScope };

function contextScopeEntries(element: Element): ContextScopeEntry[] {
  const entries: ContextScopeEntry[] = [];
  const visited = new Set<Element>();
  let candidate: Element | null = element;
  while (candidate && !visited.has(candidate)) {
    visited.add(candidate);
    const scope = contextScopes.get(candidate as HTMLElement);
    if (scope) entries.unshift({ host: candidate as HTMLElement, scope });
    candidate = candidate.assignedSlot ?? composedParent(candidate);
  }
  return entries;
}

/** Returns the applied context information used by the uix_context() console helper. */
export function inspectUixContext(element: Element) {
  const entries = contextScopeEntries(element);
  return {
    target: element,
    scopes: entries.map(({ host, scope }) => ({
      host,
      direct: describeContext(scope.direct),
      theme: scope.theme
        ? {
            binding: scope.themeBindingIndex,
            anchor: scope.themeAnchor,
            context: describeContext(scope.theme),
          }
        : undefined,
      effective: {
        debug: contextDebugEnabled(scope),
        relative_time: effectiveRelativeTimeRules(scope),
        entity_name: effectiveEntityNameRules(scope).map((rule) => ({
          when: rule.request === "default" ? "default" : formatItems(rule.request),
          use: formatItems(rule.use.items),
        })),
      },
      delivery: {
        hass: scope.facadeInstalled ?? false,
        hassFormatters: !!scope.formattersProvider,
      },
    })),
    format(entityOrState: string | Record<string, unknown>, name?: unknown, options?: unknown) {
      const nearest = entries[entries.length - 1];
      const hass = nearest ? (nearest.host as any).hass : undefined;
      const baseHass = (hass && facadeInfo.get(hass)?.base) ?? hass;
      const stateObj = typeof entityOrState === "string"
        ? hass?.states?.[entityOrState]
        : entityOrState;
      const transformed = transformEntityName(entries.map(({ scope }) => scope), stateObj, name, options);
      return {
        entity: typeof entityOrState === "string" ? entityOrState : (stateObj as any)?.entity_id,
        request: name ?? "default",
        result: transformed.name ?? "default",
        matched: transformed.matched
          ? {
              rule: transformed.matched.ruleIndex + 1,
              use: formatItems(transformed.matched.rule.use.items),
            }
          : undefined,
        formatted: stateObj && baseHass?.formatEntityName
          ? baseHass.formatEntityName(stateObj, transformed.name, transformed.options)
          : undefined,
      };
    },
  };
}

// Kept on window so console_debug remains independently loadable for its
// browser-level helper tests and for troubleshooting partial UIX loads.
(window as any).uix_context_inspect = inspectUixContext;

/** Apply direct element config synchronously, before its UIX node is attached. */
export function applyDirectContext(host: HTMLElement, value: unknown, ownerType: string): void {
  const existing = contextScopes.get(host);
  if (value === undefined) {
    // Several compatibility patches can apply UIX to the same host. Only the
    // target type that established a direct context may clear it on rebuild.
    if (!existing?.direct || existing.directOwnerType !== ownerType) return;
    const previousRules = JSON.stringify(effectiveRelativeTimeRules(existing));
    existing.direct = undefined;
    existing.directOwnerType = undefined;
    existing.debugMatches?.clear();
    if (previousRules !== JSON.stringify(effectiveRelativeTimeRules(existing))) refreshRelativeTimes(host);
    updateScopeFormatters(host, existing);
    return;
  }
  const scope = existing ?? getScope(host);
  const previousRules = JSON.stringify(effectiveRelativeTimeRules(scope));
  scope.direct = compileContext(value);
  scope.directOwnerType = ownerType;
  scope.debugMatches?.clear();
  if (previousRules !== JSON.stringify(effectiveRelativeTimeRules(scope))) refreshRelativeTimes(host);
  installHassFacade(host, scope);
  updateScopeFormatters(host, scope);
  traceContextScope(host, scope, "direct");
}

function updateThemeScope(host: HTMLElement, selected: SelectedThemeContext | undefined): void {
  const existing = contextScopes.get(host);
  if (!selected) {
    if (existing) {
      const previousRules = JSON.stringify(effectiveRelativeTimeRules(existing));
      existing.theme = undefined;
      existing.themeAnchor = undefined;
      existing.themeBindingIndex = undefined;
      existing.debugMatches?.clear();
      if (previousRules !== JSON.stringify(effectiveRelativeTimeRules(existing))) refreshRelativeTimes(host);
      updateScopeFormatters(host, existing);
    }
    return;
  }
  const scope = existing ?? getScope(host);
  const previousRules = JSON.stringify(effectiveRelativeTimeRules(scope));
  scope.theme = selected.context;
  scope.themeAnchor = selected.anchor;
  scope.themeBindingIndex = selected.bindingIndex;
  scope.debugMatches?.clear();
  if (previousRules !== JSON.stringify(effectiveRelativeTimeRules(scope))) refreshRelativeTimes(host);
  installHassFacade(host, scope);
  updateScopeFormatters(host, scope);
  traceContextScope(host, scope, "theme");
}

export async function applyThemeContext(host: HTMLElement, uix: Uix): Promise<void> {
  themeContextHosts.set(uix, host);
  const version = (themeContextVersions.get(uix) ?? 0) + 1;
  themeContextVersions.set(uix, version);
  const bindings = await get_theme_context(uix);
  if (themeContextVersions.get(uix) !== version || !uix.isConnected) return;
  if (Array.isArray(bindings) && bindings.some((binding) => typeof binding?.anchor === "string" && splitPath(binding.anchor).filter((step) => step.trim()).length > 1)) {
    watchThemeContextPaths(host, uix, bindings);
  } else {
    themeContextObservers.get(uix)?.stop();
    themeContextObservers.delete(uix);
  }
  const selected = await selectThemeContexts(host, uix, bindings);
  if (themeContextVersions.get(uix) !== version || !uix.isConnected) return;
  const previous = themeContextTargets.get(uix) ?? new Set<HTMLElement>();
  for (const target of new Set([...previous, ...selected.keys()])) {
    let owners = themeContextOwners.get(target);
    if (!owners) {
      owners = new Map();
      themeContextOwners.set(target, owners);
    }
    const choice = selected.get(target);
    const old = owners.get(uix);
    if (JSON.stringify(old) === JSON.stringify(choice)) continue;
    if (choice) owners.set(uix, choice);
    else owners.delete(uix);
    const choices = Array.from(owners.values());
    updateThemeScope(target, choices[choices.length - 1]);
  }
  themeContextTargets.set(uix, new Set(selected.keys()));
}

/** Release path observers and scope ownership when the source node is detached. */
export function disconnectThemeContext(uix: Uix): void {
  themeContextVersions.set(uix, (themeContextVersions.get(uix) ?? 0) + 1);
  themeContextObservers.get(uix)?.stop();
  themeContextObservers.delete(uix);
  for (const target of themeContextTargets.get(uix) ?? []) {
    const owners = themeContextOwners.get(target);
    if (!owners?.delete(uix)) continue;
    const choices = Array.from(owners.values());
    updateThemeScope(target, choices[choices.length - 1]);
  }
  themeContextTargets.delete(uix);
}

/** Re-resolve bindings after a detached source node is reconnected. */
export function reconnectThemeContext(uix: Uix): void {
  const host = themeContextHosts.get(uix);
  if (host) void applyThemeContext(host, uix);
}

function watchThemeContextPaths(host: HTMLElement, uix: Uix, bindings: any[]): void {
  const existing = themeContextObservers.get(uix);
  if (existing) {
    existing.update(bindings);
    return;
  }
  const observed = new WeakSet<Node>();
  const watched = new WeakSet<Element>();
  let scheduled = false;
  let filters: string[] = [];
  let filterState = "";
  const readFilterState = () => {
    const root = uix.parentNode;
    const element = root instanceof ShadowRoot ? root.host : root;
    return JSON.stringify(filters.map((filter) => element instanceof Element && matchesHostElementPath(element, filter)));
  };
  const schedule = () => {
    if (scheduled || !uix.isConnected) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      if (uix.isConnected) void applyThemeContext(host, uix);
    });
  };
  const observer = new MutationObserver((mutations) => {
    if (mutations.some((mutation) => mutation.type === "attributes" ?
      (mutation.target as Element).localName !== "uix-node" : [...mutation.addedNodes, ...mutation.removedNodes]
      .some((node) => !(node instanceof Element) || node.localName !== "uix-node"))) schedule();
  });
  const controllers: Array<{ element: any; controller: object }> = [];
  const watchElement = (element: Element) => {
    if (watched.has(element) || typeof (element as any).addController !== "function") return;
    watched.add(element);
    const controller = { hostUpdated: () => {
      const next = readFilterState();
      if (next !== filterState) {
        filterState = next;
        schedule();
      }
    } };
    controllers.push({ element, controller });
    (element as any).addController(controller);
  };
  const observeRoot = (root: Element | ShadowRoot) => {
    if (!observed.has(root)) {
      observed.add(root);
      observer.observe(root, { childList: true, attributes: true, subtree: true });
    }
    if (root instanceof Element && root.shadowRoot) observeRoot(root.shadowRoot);
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) observeRoot(element.shadowRoot);
    }
  };
  const update = (currentBindings: any[]) => {
    filters = [];
    for (const binding of currentBindings) {
      if (typeof binding?.anchor !== "string") continue;
      const steps = splitPath(binding.anchor).filter((step) => step.trim());
      if (steps.length > 1 && steps[0].startsWith("&")) filters.push(steps[0].slice(1));
    }
    filterState = readFilterState();
    const root = uix.parentNode;
    if (root instanceof Element || root instanceof ShadowRoot) observeRoot(root);
    let ancestor: Element | null = host;
    while (ancestor) {
      watchElement(ancestor);
      ancestor = composedParent(ancestor);
    }
  };
  const stop = () => {
    observer.disconnect();
    for (const { element, controller } of controllers) element.removeController?.(controller);
  };
  themeContextObservers.set(uix, { update, stop });
  update(bindings);
}

import { ContextEvent, createContext } from "@lit/context";
import { Unpromise } from "@watchable/unpromise";
import { selectTree } from "./selecttree";

function getEmbeddedCustomPanelConfig() {
  try {
    if (window.self === window.parent) return null;
    return (window.parent as any).customPanel?.panel?.config?._panel_custom ?? null;
  } catch {
    return null;
  }
}

// True when UIX is running inside a Home Assistant `panel_custom` iframe (embed_iframe: true).
export function isEmbeddedPanel() {
  return getEmbeddedCustomPanelConfig() !== null;
}

export function getCustomPanelName() {
  return getEmbeddedCustomPanelConfig()?.name || null;
}

/** True when UIX is running in an internally managed app or custom-panel frame. */
export function isFramePanel() {
  return !!window.uixFrameOptions || isEmbeddedPanel();
}

/**
 * The primary UIX theme target for the current frame.
 *
 * `uixFrameOptions` covers both app and custom-panel frames. The legacy
 * parent-window lookup remains for standalone embedded custom panels.
 */
export function getFramePanelName() {
  return window.uixFrameOptions?.themeTypes?.[0] || getCustomPanelName();
}

export async function panel_base_el() {
  const frameOptions = window.uixFrameOptions;
  if (frameOptions?.roots?.length) {
    let root = frameOptions.roots.map((name) => document.querySelector(name)).find(Boolean) as any;
    while (!root) {
      await new Promise((r) => window.setTimeout(r, 100));
      root = frameOptions.roots.map((name) => document.querySelector(name)).find(Boolean) as any;
    }
    if (!root.hass && frameOptions.hass) root.hass = frameOptions.hass;
    return root;
  }
  if (isEmbeddedPanel()) {
    const customPanelName = getCustomPanelName();
    if (customPanelName) {
      await customElements.whenDefined(customPanelName);
      while (!document.querySelector(customPanelName))
        await new Promise((r) => window.setTimeout(r, 100));
      return document.querySelector(customPanelName);
    } else {
      return Promise.reject("UIX: Not in a custom panel");
    }
  } else {
    return hass_base_el();
  }
}

export async function hass_base_el() {
  await Unpromise.race([
    customElements.whenDefined("home-assistant"),
    customElements.whenDefined("hc-main"),
  ]);

  const element = customElements.get("home-assistant")
    ? "home-assistant"
    : "hc-main";

  while (!document.querySelector(element))
    await new Promise((r) => window.setTimeout(r, 100));
  return document.querySelector(element);
}

export async function hass() {
  const frameHass = window.uixFrameOptions?.hass;
  if (frameHass) return frameHass;

  const base: any = await panel_base_el();
  while (!base.hass) await new Promise((r) => window.setTimeout(r, 100));
  return base.hass;
}

export async function provideHass(el) {
  const base: any = await panel_base_el();
  if (base.provideHass) {
    base.provideHass(el);
  } else {
    el.hass = base.hass;
    const hassDescriptor =
      Object.getOwnPropertyDescriptor(base, "hass") ||
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(base), "hass");
    let hass = base.hass;
    const originalSetter = hassDescriptor?.set?.bind(base);

    Object.defineProperty(base, "hass", {
      configurable: true,
      enumerable: hassDescriptor?.enumerable ?? true,
      get() {
        return hass;
      },
      set(value) {
        hass = value;
        originalSetter?.(value);
        el.hass = value;
      },
    });
  }
}

// Home Assistant exposes this context key for custom frontend elements.
const STATES_CONTEXT = createContext<Record<string, any>>("states");

/**
 * Since Home Assistant 2027.1 the root hass no longer changes when entity
 * states change, and its states property is a lazy getter. provideHass()
 * alone then leaves an element that is not hosted by hui-card with old
 * states. Give the element a hass with the new states whenever the states
 * context changes. Older versions keep states as a plain property and
 * provideHass() already delivers each change, so this does nothing there.
 * The element must be connected. The subscription ends when the returned
 * function is called, or at the first update after the element is removed.
 */
export function provideHassStates(el: HTMLElement, getHass: () => any): () => void {
  let active = true;
  let lastStates: Record<string, any> | undefined;
  let unsubscribe: (() => void) | undefined;
  const stop = () => {
    active = false;
    unsubscribe?.();
    unsubscribe = undefined;
  };
  const onStates = (states: Record<string, any>, nextUnsubscribe?: () => void) => {
    if (!active) {
      nextUnsubscribe?.();
      return;
    }
    if (unsubscribe && unsubscribe !== nextUnsubscribe) unsubscribe();
    unsubscribe = nextUnsubscribe;
    // The element was removed without stop() being called, e.g. its popover
    // was detached directly.
    if (!el.isConnected) {
      stop();
      return;
    }
    const current = getHass();
    if (!states || typeof states !== "object" || states === lastStates || !current) return;
    // Copy the descriptors so the lazy states getter of hass is not read.
    const descriptors: PropertyDescriptorMap = Object.getOwnPropertyDescriptors(current);
    if (typeof descriptors.states?.get !== "function") return;
    lastStates = states;
    descriptors.states = { value: states, enumerable: true, writable: true, configurable: true };
    try {
      (el as any).hass = Object.defineProperties({}, descriptors);
    } catch (err) {
      // A failing card must not stop the update for the other consumers.
      queueMicrotask(() => {
        throw err;
      });
    }
  };
  el.dispatchEvent(new ContextEvent(STATES_CONTEXT, el, onStates, true));
  return stop;
}

export async function getLovelaceRoot(document) {
  let _lovelaceRoot = await _getLovelaceRoot(document);
  while (_lovelaceRoot === null) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    _lovelaceRoot = await _getLovelaceRoot(document);
  }
  return _lovelaceRoot || null;
  
  async function _getLovelaceRoot(document)
  {  let root = await selectTree(
      document,
      "home-assistant$home-assistant-main$ha-panel-lovelace$hui-root"
    );
    if (!root) {
      let panel = await selectTree(
        document,
        "home-assistant$home-assistant-main$partial-panel-resolver>*"
      );
      if (panel?.localName !== "ha-panel-lovelace")
        return false;
    }
    if (!root)
      root = await selectTree(
        document,
        "hc-main $ hc-lovelace $ hui-view"
      );
    if (!root)
      root = await selectTree(
        document,
        "hc-main $ hc-lovelace $ hui-panel-view"
      );
    return root;
  }
}

const LOCALIZE_PATTERN = /__[^_]+__/g;

export const translate = (hass, text: String) => {
  return text.replace(LOCALIZE_PATTERN, (key) => {
    const params = key
      .slice(2, -2)
      .split(/\s*,\s*/);
    return hass?.localize?.apply(null, params) || key;
  });
};

export type Context = {
  id: string;
  user_id: string | null;
  parent_id: string | null;
};

export type HassEntityBase = {
  entity_id: string;
  state: string;
  last_changed: string;
  last_updated: string;
  attributes: HassEntityAttributeBase;
  context: Context;
};

export type HassEntityAttributeBase = {
  friendly_name?: string;
  unit_of_measurement?: string;
  icon?: string;
  entity_picture?: string;
  supported_features?: number;
  hidden?: boolean;
  assumed_state?: boolean;
  device_class?: string;
  state_class?: string;
  restored?: boolean;
};

export type HassEntity = HassEntityBase & {
  attributes: { [key: string]: any };
};

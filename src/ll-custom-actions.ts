import { hass, hass_base_el, provideHass, provideHassStates } from "./helpers/hass";
import { apply_uix, ModdedElement, UixConfig } from "./helpers/apply_uix";
import { ensureCustomElement } from "./helpers/dom/ensure-element";
import { actionHandlerBind } from "./helpers/dom/action-handler";
import { createHaButton, dispatchHaButtonAction, UixButtonConfig } from "./helpers/dom/ha-button";
import { withHaFormActionData } from "./helpers/dom/ha-form";
import {
  createLockActionDataContext,
  createLockRetryState,
  LockRetryState,
  requestLockAccess,
  withLockActionData,
} from "./helpers/lock-access";

const hassActionAnchors = new WeakMap<object, HTMLElement>();
const lockedActionRetryStates = new Map<string, LockRetryState>();
const fallbackLockedActionRetryStates = new WeakMap<EventTarget, Map<string, LockRetryState>>();

const lockedActionState = (source: EventTarget, data: Record<string, any>): LockRetryState => {
  const hasId = data.id != null && data.id !== "";
  const id = hasId ? String(data.id) : JSON.stringify({ locks: data.locks, permissive: data.permissive,
    code_dialog: data.code_dialog, locked_action: data.locked_action });
  let states = hasId ? lockedActionRetryStates : fallbackLockedActionRetryStates.get(source);
  if (!states) { states = new Map(); fallbackLockedActionRetryStates.set(source, states); }
  let state = states.get(id);
  if (!state) { state = createLockRetryState(); states.set(id, state); }
  return state;
};
const openPopoverDialogTags = new Set<string>();

interface PopoverDialogParams {
  popover: HTMLElement & { open: boolean };
  dismissible: boolean;
}

type ToastText = string | {
  translationKey: string;
  args?: Record<string, string | number>;
};

interface ToastActionData extends Record<string, any> {
  tap_action?: Record<string, any>;
  text?: ToastText;
  icon?: string;
  keepOpen?: boolean;
}

interface ToastData extends Record<string, any> {
  supportingText?: ToastText;
  action?: ToastActionData;
  secondary_action?: ToastActionData;
}

async function resolveToastIcon(icon: string, base: Element): Promise<string | undefined> {
  const iconElement = document.createElement("ha-icon") as HTMLElement & { icon?: string };
  iconElement.icon = icon;
  iconElement.style.display = "none";
  base.appendChild(iconElement);
  try {
    return await new Promise<string | undefined>((resolve) => {
      const deadline = Date.now() + 2000;
      const check = () => {
        const svg = iconElement.shadowRoot?.querySelector("ha-svg-icon") as (HTMLElement & {
          path?: string;
          secondaryPath?: string;
          viewBox?: string;
        }) | null;
        if (svg?.path) {
          // Toast actions accept only one path in the standard 24 by 24 viewBox.
          const viewBox = svg.viewBox?.trim().split(/[\s,]+/).join(" ");
          resolve(!svg.secondaryPath && (!viewBox || viewBox === "0 0 24 24") ? svg.path : undefined);
        }
        else if (Date.now() >= deadline) resolve(undefined);
        else setTimeout(check, 50);
      };
      check();
    });
  } finally {
    iconElement.remove();
  }
}

// The Home Assistant dialog manager tracks one open dialog per tag. Reuse
// tags across openings and reserve separate tags for simultaneous popovers.
class UixPopoverDialog extends HTMLElement {
  readonly dialogNext = true;
  params!: PopoverDialogParams;

  connectedCallback() {
    const { popover } = this.params;
    popover.addEventListener("closed", this.handleClosed);
    popover.open = true;
  }

  closeDialog() {
    const { popover, dismissible } = this.params;
    if (!popover.isConnected) {
      // Direct removal skips the native close event and its cleanup.
      popover.dispatchEvent(new Event("closed"));
      return true;
    }
    if (popover.open && !dismissible) {
      const { history } = window;
      // Back already consumed the dialog entry. Home Assistant keeps this
      // dialog on its stack when it refuses to close.
      if (history.state?.opensDialog && !history.state.dialog) {
        history.pushState({ dialog: this.localName }, "");
      }
      return false;
    }
    popover.open = false;
    return true;
  }

  private handleClosed = (event: Event) => {
    if (event.target !== this.params.popover) return;
    this.params.popover.removeEventListener("closed", this.handleClosed);
    const dialog = this.localName;
    this.dispatchEvent(new CustomEvent("dialog-closed", { detail: { dialog } }));
    this.remove();
    openPopoverDialogTags.delete(dialog);
  };
}

function showPopover(base: Element, params: PopoverDialogParams) {
  if (base.localName !== "home-assistant") {
    params.popover.open = true;
    return;
  }

  let slot = 1;
  while (openPopoverDialogTags.has(`uix-popover-dialog-${slot}`)) slot++;
  const dialogTag = `uix-popover-dialog-${slot}`;
  if (!customElements.get(dialogTag)) {
    customElements.define(dialogTag, class extends UixPopoverDialog {});
  }
  openPopoverDialogTags.add(dialogTag);
  base.dispatchEvent(new CustomEvent("show-dialog", {
    detail: {
      dialogTag,
      dialogImport: () => Promise.resolve(),
      dialogParams: params,
    },
    bubbles: true,
    composed: true,
  }));
}

function captureHassActionAnchor(event: Event) {
  const detail = (event as CustomEvent).detail;
  if (!detail || typeof detail !== "object") return;

  const config = (detail as any).config;
  const action = (detail as any).action;
  if (!config || typeof config !== "object" || typeof action !== "string") return;

  const actionConfig = config[`${action}_action`] ?? (config.action ? config : undefined);
  if (!actionConfig || typeof actionConfig !== "object" || actionConfig.action !== "fire-dom-event") {
    return;
  }

  const uix = actionConfig.uix ?? actionConfig.card_mod;
  if (!uix || typeof uix !== "object") return;

  const anchor = event.composedPath().find((target) => target instanceof HTMLElement);
  if (anchor instanceof HTMLElement) {
    // Home Assistant will subsequently dispatch `ll-custom`, sometimes from
    // window. Preserve the originating element without mutating the card
    // configuration, which Home Assistant may freeze.
    hassActionAnchors.set(uix, anchor);
  }
}

function hasPopoverButtonAction(config: Record<string, any>, action: unknown): boolean {
  if (typeof action !== "string") return false;
  const actionConfig = config[`${action}_action`];
  return !!actionConfig && typeof actionConfig === "object" && actionConfig.action !== "none";
}

function withPopoverFormData(config: Record<string, any>, formData: Record<string, any>): Record<string, any> {
  if (Object.keys(formData).length === 0) return config;

  const withData = (action: unknown) => {
    if (!action || typeof action !== "object" || Array.isArray(action)) return action;
    return withHaFormActionData(action as Record<string, any>, formData);
  };

  return {
    ...config,
    tap_action: withData(config.tap_action),
    hold_action: withData(config.hold_action),
    double_tap_action: withData(config.double_tap_action),
  };
}

function createPopoverButton(
  config: Record<string, any>,
  defaults: Pick<UixButtonConfig, "variant" | "appearance">,
  slot: "primaryAction" | "secondaryAction",
  closePopover?: () => void,
  formData?: () => Record<string, any>,
) {
  const buttonConfig: UixButtonConfig = {
    ...config,
    variant: config.variant ?? defaults.variant,
    appearance: config.appearance ?? defaults.appearance,
  };
  const hasAction = ["tap", "hold", "double_tap"].some((action) =>
    hasPopoverButtonAction(config, action)
  );
  let button: HTMLElement;
  button = createHaButton(buttonConfig, (event) => {
    event.stopPropagation();
    if (!hasPopoverButtonAction(config, event.detail?.action)) return;
    dispatchHaButtonAction(
      button,
      formData ? withPopoverFormData(buttonConfig, formData()) : buttonConfig,
      event,
    );
    closePopover?.();
  });
  button.slot = slot;

  isolatePopoverButton(button, hasAction ? undefined : closePopover);
  return button;
}

function createPopoverIconButton(config: Record<string, any>) {
  const buttonConfig: UixButtonConfig = { ...config };
  const button = document.createElement("ha-icon-button") as HTMLElement & { label?: string };
  const label = config.label || config.icon;
  button.slot = "headerActionItems";
  button.label = label;
  button.setAttribute("aria-label", label);
  if (config.color) button.style.color = config.color;

  const icon = document.createElement("ha-icon") as HTMLElement & { icon?: string };
  icon.icon = config.icon;
  button.append(icon);

  const hasTap = !!(buttonConfig.tap_action && buttonConfig.tap_action.action !== "none");
  const hasHold = !!(buttonConfig.hold_action && buttonConfig.hold_action.action !== "none");
  const hasDoubleClick = !!(
    buttonConfig.double_tap_action && buttonConfig.double_tap_action.action !== "none"
  );
  if (hasTap || hasHold || hasDoubleClick) {
    actionHandlerBind(button, { hasHold, hasDoubleClick });
  }
  button.addEventListener("action", (event) => {
    event.stopPropagation();
    dispatchHaButtonAction(button, buttonConfig, event as CustomEvent);
  });

  isolatePopoverButton(button);
  return button;
}

function isolatePopoverButton(button: HTMLElement, closePopover?: () => void) {
  // Keep gestures within the popover so a nested target cannot also trigger an
  // actionable ancestor. Do not use stopImmediatePropagation: the button's
  // own Home Assistant action handler must still receive them.
  const stopPropagation = (event: Event) => event.stopPropagation();
  button.addEventListener("pointerdown", stopPropagation, { passive: true });
  button.addEventListener("touchstart", stopPropagation, { passive: true });
  for (const eventName of ["touchend", "touchcancel", "mousedown", "keydown"]) {
    button.addEventListener(eventName, stopPropagation);
  }
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    closePopover?.();
  });
}

// Add a listener to execute UIX custom actions via the Home Assistant `fire-dom-event` / `ll-custom` action
window.addEventListener("uix-bootstrap", async (ev: Event) => {
  ev.stopPropagation();
  document.addEventListener("hass-action", captureHassActionAnchor, { capture: true });
  document.addEventListener("ll-custom", (event: Event) => {
    const detail = (event as CustomEvent).detail;
    if (!detail || typeof detail !== "object") {
      return;
    }
    const uix = (detail as any).uix ?? (detail as any).card_mod;
    if (!uix || typeof uix !== "object") {
      return;
    }
    const actionName = (uix as any).action;
    if (actionName && typeof actionName === "string" && typeof actionList[actionName] === "function") {
      try {
        const data = (uix as any).data ?? {};
        const capturedAnchor = hassActionAnchors.get(uix);
        hassActionAnchors.delete(uix);
        const source = (capturedAnchor
          ?? event.composedPath().find((target) => target instanceof HTMLElement)
          ?? event.target) as EventTarget;
        const result = (actionList as any)[actionName](data, uix, source);
        if (result && typeof (result as Promise<unknown>).catch === "function") {
          (result as Promise<unknown>).catch((error: unknown) => {
            console.error(`UIX: Error while executing action "${actionName}":`, error);
          });
        }
      } catch (error) {
        console.error(`UIX: Error while executing action "${actionName}":`, error);
      }
    }
  });
});

export class Actions {
  static event(name: unknown, data: unknown = {}, anchor?: unknown) {
    if (typeof name !== "string" || !name.trim()) {
      console.error("UIX: event action requires a non-empty name:", name);
      return;
    }
    const target = anchor instanceof EventTarget ? anchor : window;
    target.dispatchEvent(new CustomEvent(name, {
      bubbles: true,
      composed: true,
      detail: data,
    }));
  }
  static async clear_cache() {
    if (window.caches) {
      try {
        const cacheNames = await window.caches.keys();
        const deletePromises: Promise<boolean>[] = [];
        cacheNames.forEach((cacheName) => {
          deletePromises.push(window.caches.delete(cacheName));
        });
        await Promise.all(deletePromises);
        window.location.reload();
      } catch (error) {
        console.error("UIX: Failed to clear caches:", error);
        // Fallback: force a full reload even if cache clearing fails
        window.location.reload();
      }
    } else {
      window.location.reload();
    }
  }
  static async more_info(data: Record<string, any>) {
    const base = await hass_base_el();
    const eventName = "hass-more-info";
    const eventDetail = { ...data };
    eventDetail.entityId =  eventDetail.entity ?? eventDetail.entity_id ?? eventDetail.entityId ?? undefined;
    delete eventDetail.entity;
    delete eventDetail.entity_id;
    const event = new CustomEvent(eventName, {
      detail: eventDetail,
      bubbles: true,
      composed: true,
    });
    base.dispatchEvent(event);
  }
  static async toast(data: ToastData) {
    const dataExtensible = { ...data };
    const base = await hass_base_el();
    const eventName = "hass-notification";
    const _triggerHassAction = (action: Record<string, any>, source: HTMLElement) => {
      const config: Record<string, any> = {};
      config.tap_action = { ...action };
      source.dispatchEvent(
        new CustomEvent("hass-action", {
          bubbles: true,
          composed: true,
          detail: { config, action: "tap" },
        })
      );
    };
    const makeToastAction = async (action: ToastActionData) => {
      const { tap_action, ...toastAction } = action;
      const tapAction = tap_action ? { ...tap_action } : {};
      if (typeof toastAction.icon === "string" && /^[^:\s]+:[^:\s]+$/.test(toastAction.icon)) {
        const iconName = toastAction.icon;
        toastAction.icon = await resolveToastIcon(iconName, base);
        if (!toastAction.icon) {
          console.warn(`UIX: Could not resolve toast icon "${iconName}"`);
          toastAction.text ??= iconName;
        }
      }
      return {
        ...toastAction,
        action: () => {
          _triggerHassAction(tapAction, base as HTMLElement);
        },
      };
    };
    const [primary, secondary] = await Promise.all([
      dataExtensible.action && typeof dataExtensible.action === "object" ? makeToastAction(dataExtensible.action) : undefined,
      dataExtensible.secondary_action && typeof dataExtensible.secondary_action === "object" ? makeToastAction(dataExtensible.secondary_action) : undefined,
    ]);
    if (primary) dataExtensible.action = primary;
    if (secondary) {
      dataExtensible.secondaryAction = secondary;
      delete dataExtensible.secondary_action;
    }
    const event = new CustomEvent(eventName, {
      detail: dataExtensible,
      bubbles: true,
      composed: true,
    });
    base.dispatchEvent(event);
  }
  static async popover(data: Record<string, any>, _uix: Record<string, any>, source: EventTarget) {
    const hasContent = Object.prototype.hasOwnProperty.call(data, "content");
    const hasCard = Object.prototype.hasOwnProperty.call(data, "card");
    const dismissible = data.dismissible ?? data.dismissable ?? true;
    const target = data.target === undefined ? source : data.target;
    const timeout = data.timeout ?? 0;
    if (!Number.isInteger(timeout) || timeout < 0 || timeout > 2_147_483_647) {
      console.error("UIX: popover timeout must be an integer from 0 to 2147483647 milliseconds:", data.timeout);
      return;
    }
    if (hasContent && hasCard) {
      console.error("UIX: popover accepts either content or card, not both:", data);
      return;
    }
    if (target !== null && target !== "none" && !(target instanceof Element)) {
      console.error("UIX: popover target must be an Element or none:", target);
      return;
    }
    if (data.width != null && !["small", "large", "full"].includes(data.width)) {
      console.error("UIX: popover width must be small, large, or full:", data.width);
      return;
    }
    if (data.subtitle_position != null && !["above", "below"].includes(data.subtitle_position)) {
      console.error("UIX: popover subtitle_position must be above or below:", data.subtitle_position);
      return;
    }
    if (typeof dismissible !== "boolean") {
      console.error("UIX: popover dismissible must be a boolean:", dismissible);
      return;
    }
    if (!dismissible && data.buttons == null) {
      console.error("UIX: a non-dismissible popover requires footer buttons:", data);
      return;
    }
    if (
      data.style !== undefined &&
      (!data.style || typeof data.style !== "object" || Array.isArray(data.style))
    ) {
      console.error("UIX: popover style must be an object of CSS property names and values:", data.style);
      return;
    }
    if (
      data.uix !== undefined &&
      (!data.uix || typeof data.uix !== "object" || Array.isArray(data.uix))
    ) {
      console.error("UIX: popover uix must be an object:", data.uix);
      return;
    }

    await ensureCustomElement("ha-adaptive-popover");
    const popover: any = document.createElement("ha-adaptive-popover");
    const formDataById = new Map<string, { data: Record<string, any>; source: HTMLElement }>();
    const popoverFormData = () => {
      for (const [id, entry] of formDataById) {
        if (!entry.source.isConnected) formDataById.delete(id);
      }
      return Object.assign({}, ...Array.from(formDataById.values(), (entry) => entry.data));
    };
    popover.addEventListener("uix-form-data-changed", (event: Event) => {
      const nearestPopover = event.composedPath().find((target) =>
        target instanceof HTMLElement && target.localName === "ha-adaptive-popover",
      );
      if (nearestPopover !== popover) return;

      const detail = (event as CustomEvent<{ id?: string; data?: Record<string, any> | null }>).detail;
      if (!detail?.id) return;
      if (detail.data == null) formDataById.delete(detail.id);
      else {
        const source = event.composedPath().find((target): target is HTMLElement =>
          target instanceof HTMLElement,
        );
        if (source) formDataById.set(detail.id, { data: detail.data, source });
      }
    });
    popover.dialogAnchor = target instanceof Element ? target : undefined;
    popover.headerTitle = data.title;
    popover.headerSubtitle = data.subtitle;
    popover.width = data.width ?? "small";
    popover.withoutHeader = data.without_header === true;
    if (data.style) {
      for (const [property, value] of Object.entries(data.style)) {
        if (!property.trim() || (typeof value !== "string" && typeof value !== "number")) {
          console.error("UIX: popover style values must be strings or numbers:", data.style);
          return;
        }
        popover.style.setProperty(property, String(value));
      }
    }
    if (data.subtitle_position != null) {
      popover.setAttribute("header-subtitle-position", data.subtitle_position);
    }
    let timeoutId: number | undefined;
    let popoverCard: HTMLElement | undefined;
    let stopCardStates: (() => void) | undefined;
    const startTimeout = (event: Event) => {
      if (event.target !== popover) return;
      popover.removeEventListener("opened", startTimeout);
      timeoutId = window.setTimeout(() => {
        timeoutId = undefined;
        if (popover.isConnected) popover.open = false;
      }, timeout);
    };
    const onClosed = (event: Event) => {
      if (event.target !== popover) return;
      window.clearTimeout(timeoutId);
      stopCardStates?.();
      popover.removeEventListener("opened", startTimeout);
      popover.removeEventListener("closed", onClosed);
      popover.remove();
    };
    popover.addEventListener("closed", onClosed);
    if (timeout > 0) popover.addEventListener("opened", startTimeout);

    if (hasContent) {
      popover.innerHTML = String(data.content ?? "");
    } else if (hasCard) {
      if (!data.card || typeof data.card !== "object" || Array.isArray(data.card)) {
        console.error("UIX: popover card must be a Home Assistant card config object:", data.card);
        return;
      }
      const helpers = await (window as any).loadCardHelpers();
      const card = await helpers.createCardElement(data.card);
      card.classList.add("uix-popover-card");
      await provideHass(card);
      popover.append(card);
      popoverCard = card;
    }

    if (data.icons != null) {
      if (!Array.isArray(data.icons)) {
        console.error("UIX: popover icons must be a list:", data.icons);
        return;
      }
      for (const iconConfig of data.icons) {
        if (
          !iconConfig ||
          typeof iconConfig !== "object" ||
          Array.isArray(iconConfig) ||
          typeof iconConfig.icon !== "string" ||
          !iconConfig.icon
        ) {
          console.error("UIX: each popover icon must be a button object with an icon:", iconConfig);
          return;
        }
        popover.append(createPopoverIconButton(iconConfig));
      }
    }

    if (data.buttons != null) {
      if (typeof data.buttons !== "object" || Array.isArray(data.buttons)) {
        console.error("UIX: popover buttons must be an object:", data.buttons);
        return;
      }
      const footer = document.createElement("ha-dialog-footer");
      footer.slot = "footer";
      if (data.buttons.secondary != null) {
        if (typeof data.buttons.secondary !== "object" || Array.isArray(data.buttons.secondary)) {
          console.error("UIX: popover secondary button must be an object:", data.buttons.secondary);
          return;
        }
        footer.append(createPopoverButton(
          data.buttons.secondary,
          { variant: "neutral", appearance: "filled" },
          "secondaryAction",
          () => { popover.open = false; },
          popoverFormData,
        ));
      }
      if (data.buttons.primary != null) {
        if (typeof data.buttons.primary !== "object" || Array.isArray(data.buttons.primary)) {
          console.error("UIX: popover primary button must be an object:", data.buttons.primary);
          return;
        }
        footer.append(createPopoverButton(
          data.buttons.primary,
          { variant: "brand", appearance: "accent" },
          "primaryAction",
          () => { popover.open = false; },
          popoverFormData,
        ));
      }
      if (footer.childElementCount) {
        popover.hideCloseButton = !dismissible;
        popover.preventScrimClose = !dismissible;
        popover.append(footer);
      } else {
        console.error("UIX: popover buttons must include a primary or secondary button:", data.buttons);
        return;
      }
    }

    const base = await hass_base_el();
    if (!base?.shadowRoot) {
      console.error("UIX: popover could not find the Home Assistant shadow root:", data);
      return;
    }
    // Keep the overlay out of the dashboard view. Masonry applies a fixed
    // position to descendant ha-buttons, which otherwise also catches footer
    // buttons when the popover is inserted beside its triggering card.
    base.shadowRoot.append(popover);
    // Built-in cards read entity states from the frontend context themselves
    if (popoverCard && String(data.card?.type ?? "").startsWith("custom:")) {
      stopCardStates = provideHassStates(popoverCard, () => (base as any).hass);
    }
    if (data.uix) {
      await apply_uix(
        popover as ModdedElement,
        "dialog",
        data.uix as UixConfig,
        { config: data },
        false,
        "type-uix-popover",
      );
    }
    showPopover(base, { popover, dismissible });
  }
  static async javascript(data: Record<string, any>) {
    if (!data || typeof data.code !== "string" || !data.code.trim()) {
      console.error("UIX: Invalid or empty code for javascript action:", data);
      return;
    }
    if (
      data.variables != null &&
      (typeof data.variables !== "object" || Array.isArray(data.variables))
    ) {
      console.error("UIX: Variables must be an object for javascript action:", data.variables);
      return;
    }
    const hs = await hass();
    const code = `
      "use strict";
      ${data.code}
    `;

    let fn: Function;
    try {
      fn = new Function("hass", "variables", code);
    } catch (error) {
      console.error(
        "UIX: Failed to compile javascript action code (CSP may block unsafe-eval):",
        error
      );
      return;
    }

    try {
      fn(hs, data.variables ?? {});
    } catch (error) {
      console.error("UIX: Error while executing javascript action code:", error);
    }
  }
  static async locked_action(data: Record<string, any>, _uix: Record<string, any>, source: EventTarget) {
    if (!data || typeof data !== "object" || !data.locked_action || typeof data.locked_action !== "object") {
      console.error("UIX: locked_action requires a locked_action object:", data);
      return;
    }
    if (!(source instanceof HTMLElement)) {
      console.error("UIX: locked_action could not determine an element to show its dialog:", data);
      return;
    }

    const hs = await hass();
    const allowed = await requestLockAccess({
      config: {
        locks: data.locks,
        secure_locks: data.secure_locks,
        backend_locks: data.backend_locks,
        permissive: data.permissive,
        code_dialog: data.code_dialog && typeof data.code_dialog === "object" ? data.code_dialog : {},
      },
      user: hs?.user,
      anchor: source,
      templateVariables: { config: data },
      retryState: lockedActionState(source, data),
    });
    if (!allowed) return;

    const config: Record<string, any> = {
      tap_action: withLockActionData(data.locked_action, createLockActionDataContext(hs?.user)),
    };
    if (data.entity) config.entity = data.entity;
    source.dispatchEvent(new CustomEvent("hass-action", {
      bubbles: true,
      composed: true,
      detail: { config, action: "tap" },
    }));
  }
}

const actionList: Record<string, Function> = {
  event: (data: unknown, uix: Record<string, any>) => Actions.event(uix.name, data, uix.anchor),
  clear_cache: Actions.clear_cache,
  more_info: Actions.more_info,
  toast: Actions.toast,
  popover: Actions.popover,
  "clear-cache": Actions.clear_cache,
  "more-info": Actions.more_info,
  javascript: Actions.javascript,
  locked_action: Actions.locked_action,
};

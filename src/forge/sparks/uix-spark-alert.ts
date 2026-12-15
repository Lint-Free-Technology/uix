import { LitElement, PropertyValues, css, html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { computeCssColor } from "../../helpers/common/entity/compute_color";
import { stateColorCss } from "../../helpers/common/entity/state_color";
import { actionHandler } from "./action-handler";
import { UixForgeSparkBase } from "./uix-spark-base";

let alertComponents: Promise<void> | undefined;

function loadAlertComponents(): Promise<void> {
  if (!alertComponents) {
    alertComponents = (async () => {
      const helpers = await (window as any).loadCardHelpers();
      await helpers.createCardElement({ type: "alert", entity: "binary_sensor.uix_alert" });
    })().catch((error) => { alertComponents = undefined; throw error; });
  }
  return alertComponents;
}

class UixForgeAlert extends LitElement {
  @property({ attribute: false }) hass: any;
  @property({ attribute: false }) config: Record<string, any> = {};
  @property({ type: Boolean }) badge = false;

  private _action(ev: CustomEvent) {
    const action = ev.detail?.action;
    if (!action) return;
    this.dispatchEvent(new CustomEvent("hass-action", {
      bubbles: true, composed: true,
      detail: { config: this._actionConfig(), action },
    }));
  }

  private _actionConfig(): Record<string, any> {
    const entity = typeof this.config.entity === "string" ? this.config.entity.trim() : "";
    return { tap_action: { action: entity ? "more-info" : "none" }, ...this.config, entity: entity || undefined };
  }

  render() {
    const config = this.config;
    const entity = typeof config.entity === "string" ? config.entity.trim() : "";
    const state = entity ? this.hass?.states?.[entity] : undefined;
    if ((entity && !state) || (!entity && config.active == null)) {
      const message = entity ? `Entity not found: ${entity}` : "An entity or active condition is required";
      return this.badge ? html`<ha-badge .label=${entity}>${message}</ha-badge>` : html`<ha-card class="missing">${message}</ha-card>`;
    }
    const defaults: Record<string, string[]> = {
      alarm_control_panel: ["triggered"], cover: ["open"], lock: ["jammed", "unlocked", "open"],
    };
    const configured = config.alert_states ?? config.alert_state;
    const states = configured === undefined ? (defaults[entity.split(".")[0]] ?? ["on"]) : (Array.isArray(configured) ? configured : [configured]);
    const activeOverride = typeof config.active === "string" ? config.active.trim().toLowerCase() : config.active;
    const active = activeOverride === true || activeOverride === "true" ? true
      : activeOverride === false || activeOverride === "false" ? false
      : !!state && states.some((value: any) => String(value) === state.state);
    const requestedColor = active ? (config.alert_color ?? "state") : (config.clear_color ?? "none");
    const color = requestedColor === "none" ? undefined : requestedColor === "state" ? (state ? stateColorCss(state) : "var(--error-color)") : computeCssColor(String(requestedColor));
    const defaultName = state ? (this.hass?.formatEntityName?.(state) ?? state.attributes?.friendly_name ?? entity) : "Alert";
    const clearName = config.clear_name ?? config.name ?? defaultName;
    const name = active ? (config.alert_name ?? clearName) : clearName;
    const clearIcon = config.clear_icon ?? config.icon;
    const iconName = (active ? (config.alert_icon ?? clearIcon) : clearIcon) ?? (state ? undefined : "mdi:alert-circle-outline");
    const stateText = state ? (this.hass?.formatEntityState?.(state) ?? state.state) : undefined;
    const areaName = state ? this.hass?.formatEntityName?.(state, { type: "area" }) : undefined;
    const pulse = active && config.pulse === true;
    const actionConfig = this._actionConfig();
    const interactive = [actionConfig.tap_action, actionConfig.hold_action, actionConfig.double_tap_action].some((action) => action && action.action !== "none");
    const options = { hasHold: !!actionConfig.hold_action && actionConfig.hold_action.action !== "none", hasDoubleClick: !!actionConfig.double_tap_action && actionConfig.double_tap_action.action !== "none", disabled: !interactive };
    const icon = state ? html`<ha-state-icon slot="icon" .stateObj=${state} .icon=${iconName}></ha-state-icon>` : html`<ha-icon slot="icon" .icon=${iconName}></ha-icon>`;
    if (this.badge) {
      const showName = config.show_name !== false;
      const showState = config.show_state !== false;
      const content = showState && state ? stateText : showName ? name : "";
      return html`<ha-badge class="alert ${pulse ? "pulse" : ""}" style=${color ? `--ha-alert-color: ${color}` : ""}
        .type=${interactive ? "button" : "badge"} .label=${showState && showName && state ? name : undefined}
        .iconOnly=${!content} .accessibleLabel=${name} .actionHandler=${actionHandler(options)} @action=${this._action}>
        ${config.show_icon !== false ? icon : nothing}${content}
      </ha-badge>`;
    }
    return html`<ha-card class="alert ${pulse ? "pulse" : ""}" style=${color ? `--ha-alert-color: ${color}` : ""}>
      <ha-tile-container .vertical=${config.vertical === true} .interactive=${interactive} .actionHandlerOptions=${options} @action=${this._action}>
        <ha-tile-icon slot="icon">${icon}</ha-tile-icon>
        <ha-tile-info slot="info"><span slot="primary">${name}</span>
          ${config.hide_state || !state ? nothing : html`<span slot="secondary">${stateText} · <ha-relative-time .datetime=${state.last_changed} .format=${"short"}></ha-relative-time>${areaName ? html` · ${areaName}` : nothing}</span>`}
        </ha-tile-info>
      </ha-tile-container>
    </ha-card>`;
  }

  static styles = css`
    :host { display: block; --ha-alert-pulse-duration: 1s; --ha-alert-pulse-opacity: 0.3; --ha-alert-badge-background: var(--ha-card-background, var(--card-background-color, white)); }
    .alert { position: relative; isolation: isolate; --tile-color: var(--ha-alert-color, var(--secondary-text-color)); --badge-color: var(--ha-alert-color, var(--secondary-text-color)); }
    ha-card.alert { overflow: hidden; height: 100%; }
    ha-card:has(ha-tile-container[focused]) {
      --shadow-default: var(--ha-card-box-shadow, 0 0 0 0 transparent);
      --shadow-focus: 0 0 0 1px var(--tile-color);
      border-color: var(--tile-color);
      box-shadow: var(--shadow-default), var(--shadow-focus);
    }
    ha-badge.alert { display: block; border-radius: var(--ha-badge-border-radius, calc(var(--ha-border-radius-lg) + 3px)); background: var(--ha-alert-badge-background); --ha-card-background: transparent; }
    .alert::before { position: absolute; inset: 0; border-radius: inherit; background: var(--ha-alert-color); content: ""; opacity: var(--ha-alert-pulse-opacity); pointer-events: none; z-index: -1; }
    .pulse::before { animation: uix-alert-pulse var(--ha-alert-pulse-duration) ease-in-out infinite alternate; }
    @keyframes uix-alert-pulse { from { opacity: 0; } to { opacity: var(--ha-alert-pulse-opacity); } }
    @media (prefers-reduced-motion: reduce) { .pulse::before { animation: none; } }
    ha-tile-container { position: relative; }
    ha-tile-icon { --tile-icon-color: var(--tile-color); }
    .missing { padding: 16px; }
  `;
}

if (!customElements.get("uix-forge-alert")) customElements.define("uix-forge-alert", UixForgeAlert);

export class UixForgeSparkAlert extends UixForgeSparkBase {
  type = "alert";
  static readonly editorOptions = ["entity", "alert_state", "alert_states", "active", "alert_color", "clear_color", "pulse", "name", "alert_name", "clear_name", "icon", "alert_icon", "clear_icon", "hide_state", "vertical", "show_name", "show_state", "show_icon", "tap_action", "hold_action", "double_tap_action"];
  private _element?: UixForgeAlert;
  private _style?: HTMLStyleElement;

  connectedCallback(): void { this._attach(this._beginUpdate()); }
  updated(_changedProperties: PropertyValues): void { this._attach(this._beginUpdate()); }
  disconnectedCallback(): void { this._cancelPending(); this._callGeneration++; this._remove(); }

  configUpdated(config: Record<string, any>): void {
    super.configUpdated(config);
    if (this._element) {
      this._element.config = config;
      this._element.requestUpdate();
    }
  }

  private _remove(): void {
    this._element?.remove();
    this._style?.remove();
    this._element = undefined;
    this._style = undefined;
  }

  private async _attach(generation: number): Promise<void> {
    const type = this.controller.forge.forgedElementConfig?.type;
    const badge = type === "custom:uix-forge-blank-badge";
    if (!badge && type !== "custom:uix-forge-blank-card") { this._remove(); return; }
    try {
      await loadAlertComponents();
    } catch (error) {
      console.error("UIX Forge: Unable to load alert components", error);
      return;
    }
    if (generation !== this._callGeneration) return;
    const target = (await this.controller.target(this.defaultTarget(""), this._cancel))?.[0];
    if (generation !== this._callGeneration || !target) return;
    const root = target.getRootNode() as ShadowRoot;
    const wrapper = target.parentElement;
    if (!wrapper) return;
    if (!this._element || this._element.parentNode !== wrapper.parentNode) {
      this._remove();
      this._element = document.createElement("uix-forge-alert") as UixForgeAlert;
      wrapper.parentNode?.insertBefore(this._element, wrapper.nextSibling);
      this._style = document.createElement("style");
      const wrapperTag = badge ? "ha-badge" : "ha-card";
      // Keep the blank wrapper available when other Sparks add content to it.
      this._style.textContent = `
        ${wrapperTag}:not(:has(> :not(.content), > .content:not(:empty))) { display: none; }
        ${wrapperTag} > .content:empty { display: none; }
      `;
      root.appendChild(this._style);
    }
    this._element.badge = badge;
    this._element.config = this.config;
    this._element.hass = this.controller.forge.hass;
  }
}

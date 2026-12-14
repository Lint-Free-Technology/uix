import { PropertyValues } from "lit";
import { UixLockOverlay } from "../../helpers/dom/lock-overlay";
import { createLockActionDataContext, withLockActionData } from "../../helpers/lock-access";
import { UixForgeSparkBase } from "./uix-spark-base";

/** Forge wrapper for the shared lock overlay. */
export class UixForgeSparkLock extends UixForgeSparkBase {
  type = "lock";
  static readonly editorOptions = ["for", "entity", "locks", "secure_locks", "permissive", "code_dialog", "action", "icon_locked", "icon_unlocked", "icon_locked_color", "icon_unlocked_color", "icon_size", "icon_position", "duration", "unlocked_action"];

  private targetSelector = "";
  private entity = "";
  private unlockedAction: Record<string, any> | null = null;
  private readonly lock: UixLockOverlay;

  constructor(controller: any, config: Record<string, any>) {
    super(controller, config);
    this.lock = new UixLockOverlay({
      id: `uix-forge-lock-${Math.random().toString(36).slice(2, 11)}`,
      overlayAttribute: "data-uix-forge-lock-id",
      getUser: () => this.controller.forge.hass?.user,
      getTemplateVariables: () => ({ config: { ...this.controller.forge.config, element: this.controller.forge.forgedElementConfig } }),
      isRow: () => this.controller.forge.mold?.isRow() === true,
      onUnlocked: (overlay) => this.executeUnlockAction(overlay),
    });
    this.applyConfig(config);
  }

  configUpdated(config: Record<string, any>): void {
    super.configUpdated(config);
    this.applyConfig(config);
  }

  private applyConfig(config: Record<string, any>): void {
    this.targetSelector = config.for || this.defaultTarget("");
    this.entity = config.entity || "";
    this.unlockedAction = config.unlocked_action || null;
    this.lock.configure(config);
  }

  updated(_changedProperties: PropertyValues): void {
    if (_changedProperties.has("hass")) {
      const previous = _changedProperties.get("hass") as any;
      const current = this.controller.forge.hass;
      if (previous?.user?.id !== current?.user?.id || previous?.user?.name !== current?.user?.name
          || previous?.user?.is_admin !== current?.user?.is_admin || previous?.connected !== current?.connected) this.lock.refreshAccess();
      else if (previous?.states !== current?.states) this.lock.refreshDynamic();
    }
    this.attach(this._beginUpdate());
  }

  connectedCallback(): void {
    this.attach(this._beginUpdate());
  }

  disconnectedCallback(): void {
    this._cancelPending();
    this.lock.detach();
  }

  private async attach(generation: number): Promise<void> {
    const elements = await this.controller.target(this.targetSelector || "element", this._cancel);
    if (generation !== this._callGeneration) return;
    const target = elements?.[0] as HTMLElement | undefined;
    if (target) this.lock.attach(target);
  }

  private executeUnlockAction(source: HTMLElement): void {
    const unlockedAction = this.unlockedAction;
    if (!unlockedAction?.action) return;
    const action = unlockedAction.action;
    if (action.startsWith("element_")) {
      source.dispatchEvent(new CustomEvent("hass-action", {
        bubbles: true,
        composed: true,
        detail: { config: this.controller.forge.forgedElementConfig, action: action.slice("element_".length) },
      }));
      return;
    }
    const config: Record<string, any> = {
      tap_action: withLockActionData(
        unlockedAction,
        createLockActionDataContext(this.controller.forge.hass?.user),
      ),
    };
    if (this.entity) config.entity = this.entity;
    source.dispatchEvent(new CustomEvent("hass-action", {
      bubbles: true,
      composed: true,
      detail: { config, action: "tap" },
    }));
  }
}

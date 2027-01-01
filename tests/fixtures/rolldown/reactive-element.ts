import { ReactiveElement } from "@lit/reactive-element";
import { property, state } from "@lit/reactive-element/decorators.js";
import { initialTab } from "./dependency.js";

class Probe extends ReactiveElement {
  @property({ attribute: false }) hass: any;
  @property({ type: Boolean }) badge = false;
  @state() private _tab = initialTab;
  @state() private _config?: Record<string, unknown>;
  changes: string[] = [];

  createRenderRoot() { return {} as ShadowRoot; }

  update(changed: Map<PropertyKey, unknown>) {
    super.update(changed);
    for (const key of changed.keys()) this.changes.push(String(key));
  }

  setTab(value: string) { this._tab = value; }
  setConfig(value: Record<string, unknown>) { this._config = value; }
  startUpdating() { this.enableUpdating(true); }
}

if (!customElements.get("uix-reactivity-probe")) customElements.define("uix-reactivity-probe", Probe);

export async function checkReactivity() {
  const probe = new Probe();
  probe.startUpdating();
  await probe.updateComplete;
  const initial = {
    badge: probe.badge,
    tab: probe["_tab"],
    ownsBadge: Object.prototype.hasOwnProperty.call(probe, "badge"),
    ownsHass: Object.prototype.hasOwnProperty.call(probe, "hass"),
  };
  probe.changes = [];
  probe.badge = true;
  probe.hass = { connected: true };
  probe.setTab("forge");
  probe.setConfig({ active: true });
  await probe.updateComplete;
  return { initial, changes: probe.changes.sort() };
}

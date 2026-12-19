import { createContext } from "@lit/context";
import { css } from "lit";

export const statesContext = createContext<any>("states");
export const registriesContext = createContext<any>("hassRegistries");
export const internationalizationContext = createContext<any>("hassInternationalization");
export const apiContext = createContext<any>("hassApi");
export const configContext = createContext<any>("hassConfig");
export const formattersContext = createContext<any>("hassFormatters");
// Typography shared by Home Assistant's tools-state and renderer.
export const haStyle = css`
  :host {
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body);
    -webkit-font-smoothing: var(--ha-font-smoothing);
    -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
    font-size: var(--ha-font-size-m);
    font-weight: var(--ha-font-weight-normal);
    line-height: var(--ha-line-height-normal);
  }

  h1 {
    font-family: var(--ha-font-family-heading);
    -webkit-font-smoothing: var(--ha-font-smoothing);
    -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
    font-size: var(--ha-font-size-2xl);
    font-weight: var(--ha-font-weight-normal);
    line-height: var(--ha-line-height-condensed);
  }

  a { color: var(--primary-color); }
  .secondary { color: var(--secondary-text-color); }
`;
export const computeAreaName = (area: any) => area.name?.trim();
export const computeDeviceName = (device: any) => (device.name_by_user || device.name)?.trim();
export const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const copyToClipboard = (value: string) => navigator.clipboard.writeText(value);
export const formatDateTimeWithSeconds = (date: Date, locale: any, config: any) => {
  const timeZone = locale?.time_zone === "local" ? undefined : config?.time_zone;
  let hour12: boolean | undefined;
  if (locale?.time_format === "12") hour12 = true;
  if (locale?.time_format === "24") hour12 = false;
  return new Intl.DateTimeFormat(locale?.language, {
    year: "numeric", month: "long", day: "numeric", hour: "numeric",
    minute: "2-digit", second: "2-digit", timeZone, hour12,
  }).format(date);
};
export const fireEvent = (node: HTMLElement, type: string, detail: any) => node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
export const showToast = (node: HTMLElement, detail: any) => fireEvent(node, "hass-notification", detail);
export const showAlertDialog = (_node: HTMLElement, detail: any) => window.alert(detail.text);

// Keep the legacy labels if a future Home Assistant removes these translation keys.
const LEGACY_LABELS: Record<string, string> = {
  title: "States", description1: "Set the current state representation of an entity within Home Assistant.",
  description2: "If the entity belongs to a device, there will be no actual communication with that device.",
  entity: "Entity", state: "State", attributes: "Attributes", state_attributes: "State attributes (YAML, optional)",
  set_state: "Set state", current_entities: "Current entity states", filter_entities: "Filter entities",
  filter_states: "Filter states", filter_attributes: "Filter attributes", no_entities: "No entities",
  more_info: "More information", alert_entity_field: "Entity is a mandatory field",
  last_updated: "Last updated", last_changed: "Last changed", copy_id: "Copy ID to clipboard",
};
const COMMON_LABELS: Record<string, string> = {
  "ui.panel.config.entities.picker.headers.device": "Device",
  "ui.panel.config.entities.picker.headers.area": "Area",
  "ui.panel.config.generic.headers.area": "Area",
};

export const localize = (i18n: any, key: string): string => {
  const value = i18n.localize(key);
  if (value && value !== key) return value;
  const prefix = "ui.panel.config.tools.tabs.states.";
  return (key.startsWith(prefix) && LEGACY_LABELS[key.slice(prefix.length)]) || COMMON_LABELS[key] || key;
};

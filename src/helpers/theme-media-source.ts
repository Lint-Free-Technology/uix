import { load, YAML11_SCHEMA } from "js-yaml";
import { hass, isFramePanel } from "./hass";
import { getKnownPanelState, getPanelState } from "./panel";
import { standardTemplateVariables } from "./templates";
import { normalizeThemeName } from "./theme_utils";

const DEFAULT_INTERVAL = 23 * 60 * 60 * 1000;
const RETRY_INTERVAL = 60 * 1000;
const MAX_INTERVAL = 0x7fffffff;

type Entry = {
  name: string;
  template: string;
  interval: number;
  source: string;
  generation: number;
  requestGeneration?: number;
  timer?: number;
  subscriptionRetry?: number;
  binding?: number;
  unsubscribe?: () => Promise<void>;
};

/** Decode the quoted URL emitted by ThemeMediaSource; keep existing plain values unchanged. */
export function readMediaSourceCssValue(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const decoded = JSON.parse(trimmed);
      if (typeof decoded === "string") return decoded;
    } catch (_error) { /* Existing CSS values need not be JSON strings. */ }
  }
  return trimmed;
}

function interval(value: unknown): number {
  if (value === undefined) return DEFAULT_INTERVAL;
  if (typeof value !== "string") throw new Error("refresh must be a duration such as 6h");
  const match = /^(\d+(?:\.\d+)?)\s*(s|m|h|d)$/.exec(value.trim());
  if (!match) throw new Error("refresh must be a duration such as 6h");
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const ms = Number(match[1]) * units[match[2]];
  if (ms < 1000 || ms > MAX_INTERVAL) throw new Error("refresh must be between 1 second and 24 days");
  return ms;
}

/** Manages the selected global theme's template subscriptions and document variables. */
export class ThemeMediaSource {
  private entries = new Map<string, Entry>();
  private config: unknown;

  constructor() {
    document.addEventListener("uix-update", (event: Event) => {
      if ((event as CustomEvent).detail?.variablesChanged) this.rebind();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) this.refresh();
    });
  }

  update(themes: any): void {
    const mode = themes?.darkMode ? "dark" : "light";
    const selected = themes?.theme === "default" ? themes?.default_theme : themes?.theme;
    const definition = (name: string) => {
      const theme = themes?.themes?.[name];
      return { ...theme, ...theme?.modes?.[mode] };
    };
    const selectedTheme = definition(selected);
    const name = normalizeThemeName(selectedTheme["uix-theme"]) || normalizeThemeName(selectedTheme["card-mod-theme"]) || selected;
    const config = definition(name)["uix-media-source"];
    if (config === this.config) return;
    this.config = config;
    const desired = new Map<string, { template: string; interval: number }>();
    if (config !== undefined && config !== "") {
      try {
        if (typeof config !== "string") throw new Error("Use uix-media-source: | followed by a YAML mapping");
        const parsed = load(config, { schema: YAML11_SCHEMA });
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Expected a YAML mapping");
        for (const [key, value] of Object.entries(parsed)) {
          try {
            if (!/^[a-zA-Z0-9_]+$/.test(key)) throw new Error("Names must contain only letters, numbers and underscores");
            const options = typeof value === "string" ? { template: value } : value as Record<string, unknown>;
            if (!options || typeof options !== "object" || Array.isArray(options) || Object.keys(options).some(k => k !== "template" && k !== "refresh") || typeof options.template !== "string" || !options.template.trim()) throw new Error("Expected a media source string or a mapping with template and optional refresh");
            desired.set(key, { template: options.template, interval: interval(options.refresh) });
          } catch (error) {
            console.warn(`UIX: Invalid uix-media-source entry ${key}:`, error);
          }
        }
      } catch (error) {
        console.warn("UIX: Invalid uix-media-source configuration:", error);
      }
    }
    for (const [key, entry] of this.entries) {
      const next = desired.get(key);
      if (!next || next.template !== entry.template || next.interval !== entry.interval) {
        this.dispose(entry);
        this.entries.delete(key);
      } else desired.delete(key);
    }
    for (const [key, value] of desired) {
      const entry: Entry = { name: key, ...value, source: "", generation: 0 };
      this.entries.set(key, entry);
      void this.bind(entry);
    }
  }

  refresh(): void {
    for (const entry of this.entries.values()) {
      if (entry.source) void this.resolve(entry);
      if (!entry.unsubscribe && entry.binding === undefined && (entry.template.includes("{{") || entry.template.includes("{%"))) {
        window.clearTimeout(entry.subscriptionRetry);
        entry.subscriptionRetry = undefined;
        void this.bind(entry);
      }
    }
  }

  private rebind(): void {
    for (const entry of this.entries.values()) {
      if (!entry.template.includes("{{") && !entry.template.includes("{%")) continue;
      entry.generation++;
      void entry.unsubscribe?.();
      entry.unsubscribe = undefined;
      entry.binding = undefined;
      window.clearTimeout(entry.subscriptionRetry);
      entry.subscriptionRetry = undefined;
      this.setSource(entry, "");
      void this.bind(entry);
    }
  }

  private async bind(entry: Entry): Promise<void> {
    if (entry.binding !== undefined) return;
    const generation = ++entry.generation;
    if (!entry.template.includes("{{") && !entry.template.includes("{%")) {
      this.setSource(entry, entry.template);
      return;
    }
    entry.binding = generation;
    try {
      const hs = await hass();
      const panel = isFramePanel() ? getKnownPanelState() : await getPanelState();
      if (!this.current(entry, generation)) return;
      const unsubscribe = await hs.connection.subscribeMessage((result: any) => {
        if (!this.current(entry, generation)) return;
        this.setSource(entry, result.error ? "" : String(result.result ?? ""));
      }, { type: "render_template", template: entry.template, variables: standardTemplateVariables(hs, {}, panel), report_errors: true });
      if (!this.current(entry, generation)) { void unsubscribe(); return; }
      entry.unsubscribe = unsubscribe;
    } catch (error) {
      if (this.current(entry, generation)) {
        console.warn(`UIX: Unable to subscribe to media source ${entry.name}; retrying:`, error);
        entry.subscriptionRetry = window.setTimeout(() => {
          entry.subscriptionRetry = undefined;
          if (this.current(entry, generation)) void this.bind(entry);
        }, RETRY_INTERVAL);
      }
    } finally {
      if (entry.binding === generation) entry.binding = undefined;
    }
  }

  private current(entry: Entry, generation: number): boolean {
    return this.entries.get(entry.name) === entry && entry.generation === generation;
  }

  private setSource(entry: Entry, value: string): void {
    const source = value.trim();
    if (source === entry.source) return;
    entry.source = source;
    window.clearTimeout(entry.timer);
    this.publish(entry, "");
    if (source.startsWith("media-source://")) void this.resolve(entry);
    else if (source) console.warn(`UIX: Invalid media source for ${entry.name}`);
  }

  private async resolve(entry: Entry): Promise<void> {
    const source = entry.source;
    if (!source.startsWith("media-source://")) return;
    const request = entry.requestGeneration = (entry.requestGeneration || 0) + 1;
    window.clearTimeout(entry.timer);
    try {
      const hs = await hass();
      const result = await hs.callWS({ type: "media_source/resolve_media", media_content_id: source });
      if (this.entries.get(entry.name) !== entry || entry.source !== source || entry.requestGeneration !== request) return;
      if (typeof result?.url !== "string" || !result.url || /[\x00-\x1f\x7f]/.test(result.url) || !/^(?:https?:\/\/|\/)/i.test(result.url) || result.url.startsWith("//")) throw new Error("Resolver returned an invalid URL");
      this.publish(entry, result.url);
      entry.timer = window.setTimeout(() => void this.resolve(entry), entry.interval);
    } catch (_error) {
      if (this.entries.get(entry.name) !== entry || entry.source !== source || entry.requestGeneration !== request) return;
      this.publish(entry, "");
      console.warn(`UIX: Failed to resolve media source ${entry.name}; retrying.`);
      entry.timer = window.setTimeout(() => void this.resolve(entry), Math.min(RETRY_INTERVAL, entry.interval));
    }
  }

  private publish(entry: Entry, url: string): void {
    const style = document.documentElement.style;
    const name = `--uix-media-source-${entry.name}`;
    const next = url ? JSON.stringify(url) : "";
    if (style.getPropertyValue(name) === next) return;
    if (url) {
      style.setProperty(name, next);
      style.setProperty(`${name}-url`, `url(${next})`);
    } else {
      style.removeProperty(name);
      style.removeProperty(`${name}-url`);
    }
    window.dispatchEvent(new CustomEvent("uix-media-source-update", { detail: { name: entry.name } }));
  }

  private dispose(entry: Entry): void {
    entry.generation++;
    entry.source = "";
    window.clearTimeout(entry.timer);
    window.clearTimeout(entry.subscriptionRetry);
    void entry.unsubscribe?.();
    this.publish(entry, "");
  }
}

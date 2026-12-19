import { LitElement, css, html } from "lit";
import { consume } from "@lit/context";
import { customElement, property, state } from "lit/decorators.js";
import "./state";
import { internationalizationContext, localize } from "./support";

@customElement("uix-tools-panel")
class UixToolsPanel extends LitElement {
  @property({ attribute: false }) hass: any;
  @property({ type: Boolean }) narrow = false;
  @state() private ready = false;
  @state() private loadError = false;
  @state() @consume({ context: internationalizationContext, subscribe: true })
  private i18n?: any;
  private translationLanguage?: string;

  protected updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed);
    if (!changed.has("i18n") || !this.i18n?.language || this.translationLanguage === this.i18n.language) return;
    const language = this.i18n.language;
    this.translationLanguage = language;
    // A custom panel does not automatically load the config translation fragment.
    void this.i18n.loadFragmentTranslation("config").catch((error: unknown) => {
      if (this.translationLanguage === language) this.translationLanguage = undefined;
      console.warn("UIX Tools could not load Home Assistant config translations", error);
    });
  }

  async connectedCallback() {
    super.connectedCallback();
    try {
      await customElements.whenDefined("partial-panel-resolver");
      const resolver: any = document.createElement("partial-panel-resolver");
      await resolver._getRoutes([{ component_name: "config", url_path: "uix-config" }]).routes["uix-config"].load();
      const config: any = document.createElement("ha-panel-config");
      await config.routerOptions.routes.tools.load();
      const router: any = document.createElement("tools-router");
      // The action and template tools load the shared HA controls without
      // depending on Home Assistant retaining its old States tool.
      await Promise.all([router.routerOptions.routes.action.load(), router.routerOptions.routes.template.load(), config.routerOptions.routes.entities.load()]);
      const required = ["ha-top-app-bar-fixed", "ha-menu-button", "ha-tab-group", "ha-tab-group-tab", "ha-entity-picker", "ha-expansion-panel", "ha-input", "ha-input-search", "ha-checkbox", "ha-yaml-editor", "ha-button", "ha-icon-button", "ha-svg-icon", "ha-alert"];
      const missing = required.filter((tag) => !customElements.get(tag));
      if (missing.length) throw new Error(`Missing Home Assistant components: ${missing.join(", ")}`);
      this.ready = true;
    } catch (error) {
      console.error("UIX Tools could not load Home Assistant components", error);
      this.loadError = true;
    }
  }

  render() {
    return html`<ha-top-app-bar-fixed .narrow=${this.narrow}>
      <ha-menu-button slot="navigationIcon" .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
      <div slot="title">UIX Tools</div>
      <ha-tab-group slot="subRow">
        <ha-tab-group-tab slot="nav" panel="states" .active=${true}>
          <a href="/uix-tools" @click=${(event: Event) => event.preventDefault()}>
            ${this.i18n ? localize(this.i18n, "ui.panel.config.tools.tabs.states.title") : "States"}
          </a>
        </ha-tab-group-tab>
      </ha-tab-group>
      ${this.loadError ? html`<p>Unable to load Home Assistant components.</p>` : this.ready ? html`<uix-tools-state .hass=${this.hass} .narrow=${this.narrow}></uix-tools-state>` : html`<p>Loading…</p>`}
    </ha-top-app-bar-fixed>`;
  }
  static styles = css`
    :host {
      display: block;
      height: 100%;
      --app-header-background-color: var(--sidebar-background-color);
      --app-header-text-color: var(--sidebar-text-color);
      --app-header-border-bottom: 1px solid var(--divider-color);
    }

    ha-tab-group {
      --ha-tab-active-text-color: var(--app-header-text-color, var(--primary-text-color));
      --ha-tab-indicator-color: var(--app-header-text-color, var(--primary-text-color));
      --ha-tab-track-color: transparent;
    }

    ha-tab-group-tab::part(base) { padding: 0; }
    ha-tab-group-tab a {
      color: inherit;
      text-decoration: none;
      display: flex;
      align-items: center;
      padding: 1em 1.5em;
    }
  `;
}

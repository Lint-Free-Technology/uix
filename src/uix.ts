import { LitElement, html } from "lit";
import { property } from "lit/decorators.js";
import {
  hasTemplate,
  bind_template,
  unbind_template,
} from "./helpers/templates";
import pjson from "../package.json";
import {
  get_theme,
  get_theme_macros,
  getThemeTargetElement,
} from "./helpers/themes";
import { normalizeThemeName } from "./helpers/theme_utils";
import { selectTree } from "./helpers/selecttree";
import {
  apply_uix,
  apply_uix_compatible,
  buildMacros,
  buildBillets,
  BilletConfig,
  MacroConfig,
  UixStyle,
} from "./helpers/apply_uix";
import { compare_deep, merge_deep } from "./helpers/dict_functions";
import { applyFrontendThemeOnElement } from "./helpers/frontend_themes";
import { getCustomPanelName, getFramePanelName, isFramePanel } from "./helpers/hass";
import { disconnectThemeContext, reconnectThemeContext } from "./context/uix-context";

declare global {
  interface HTMLElementTagNameMap {
    "uix-node": Uix;
  }
}

export class Uix extends LitElement {
  @property({ attribute: "uix-type", reflect: true }) type: string;
  variables: any;
  dynamicVariablesHaveChanged: boolean = false;
  uix_children: Record<string, Array<Promise<Uix>>> = {};
  uix_parent?: Uix = undefined;
  uix_class?: string = undefined;
  classes: string[] = [];
  macros: Record<string, MacroConfig | string> = {};
  billets: BilletConfig = {};
  private _theme?: string;
  private _themeAppliedByUix: boolean = false;

  debug: boolean = false;

  uix_input: UixStyle;
  _fixed_styles: Record<string, UixStyle> = {};
  _fixed_macros: Record<string, MacroConfig | string> = {};
  _macro_string: string = "";
  _billet_string: string = "";
  _styles: string = "";
  _processStylesOnConnect: boolean = false;
  private _pendingThemeUpdate: boolean = false;
  private _themeUpdateGeneration: number = 0;
  @property() _rendered_styles: string = "";
  _renderer: (_: string) => void;

  private _uixUpdateListener = (ev: Event) => {
    const detail = (ev as CustomEvent<{ reason?: string; variablesChanged?: boolean }>).detail;
    const isThemeUpdate = detail?.reason === "theme";
    const themeUpdateGeneration = isThemeUpdate ? ++this._themeUpdateGeneration : 0;
    this.dynamicVariablesHaveChanged = detail?.variablesChanged || false;
    if (isThemeUpdate) this._pendingThemeUpdate = true;
    if (!this.isConnected) {
      this._processStylesOnConnect = true;
      return;
    }
    // A style-update event is not guaranteed when the refreshed CSS is unchanged.
    // Wait for the node refresh so this per-node theme event has a ready target.
    void this._process_styles(this.uix_input).then(() => {
      if (!isThemeUpdate || !this.isConnected || themeUpdateGeneration !== this._themeUpdateGeneration) return;
      this._pendingThemeUpdate = false;
      this.dispatchEvent(new CustomEvent("uix-theme-update", {
        detail: { uix_node: this },
        bubbles: true,
        composed: true,
      }));
    });
  };

  _cancel_style_child = [];

  private _wrapperUpdateRoot?: Node;
  private _connectionGeneration = 0;
  private _onWrapperUpdated = (event: Event) => {
    const source = event.composedPath()[0] as Element | undefined;
    if (!this.isConnected || (source?.localName !== "hui-card" && source?.localName !== "hui-badge")) return;
    void this.refresh();
  };

  private _stopWatchingWrapperUpdates() {
    this._wrapperUpdateRoot?.removeEventListener("card-updated", this._onWrapperUpdated, { capture: true });
    this._wrapperUpdateRoot?.removeEventListener("badge-updated", this._onWrapperUpdated, { capture: true });
    this._wrapperUpdateRoot = undefined;
  }

  _observer: MutationObserver = new MutationObserver((mutations) => {
    // MutationObserver to keep track of any changes to the parent element
    // e.g. when elements are changed after creation.
    // The observer is activated in _connect() only if there are any styles
    //  which should be applied to children
    if (this.debug) {
      this._debug("Mutations observed:", mutations);
    }
    let stop = true;
    for (const m of mutations) {
      if ((m.target as any).localName === "uix-node") return;
      if (m.addedNodes.length)
        m.addedNodes.forEach((n) => {
          if ((n as any).localName !== "uix-node") stop = false;
        });
      if (m.removedNodes.length)
        m.removedNodes.forEach((n) => {
          if ((n as any).localName !== "uix-node") stop = false;
        });
    }

    if (stop) return;
    this.refresh();
  });

  static get applyToElement() {
    // This gets the compatibility wrapper for backwards compatibility with uix 3.3.
    // The wrapper should be removed at earliest June 2024, or if uix 4.0 is released
    return apply_uix_compatible;
  }

  connectedCallback() {
    super.connectedCallback();
    reconnectThemeContext(this);
    document.addEventListener("uix-update", this._uixUpdateListener);
    if (this._processStylesOnConnect || this._pendingThemeUpdate) {
      this._processStylesOnConnect = false;
      this._debug("Processing styles on (Re)connect:", 
        "type:",
        this.type,
        "for:",
        ...((this as any)?.parentNode?.host
        ? ["#shadow-root of:", (this as any)?.parentNode?.host]
        : [this.parentElement ?? this.parentNode]),
      );
      const isThemeUpdate = this._pendingThemeUpdate;
      const themeUpdateGeneration = this._themeUpdateGeneration;
      void this._process_styles(this.uix_input).then(() => {
        if (!isThemeUpdate || !this.isConnected || themeUpdateGeneration !== this._themeUpdateGeneration) return;
        this._pendingThemeUpdate = false;
        this.dispatchEvent(new CustomEvent("uix-theme-update", {
          detail: { uix_node: this },
          bubbles: true,
          composed: true,
        }));
      });
    } else {
      this.refresh();
    }

    // Make sure the uix element is invisible
    this.setAttribute("slot", "none");
    this.style.display = "none";
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    disconnectThemeContext(this);
    this._themeUpdateGeneration += 1;
    this._disconnect();

    // DOM moves disconnect and reconnect custom elements synchronously. Delay
    // unsubscription so those moves retain their listener; a node that remains
    // detached becomes stale and will process current styles when reconnected.
    Promise.resolve().then(() => {
      if (this.isConnected) return;
      document.removeEventListener("uix-update", this._uixUpdateListener);
      this._processStylesOnConnect = true;
    });
  }

  set styles(stl: UixStyle) {
    // Parsing styles is expensive, so only do it if things have actually changed
    if (compare_deep(stl, this.uix_input)) return;

    this.uix_input = stl;
    if (!this.isConnected) {
      this._processStylesOnConnect = true;
      return;
    }
    this._process_styles(stl);
  }

  get styles(): UixStyle {
    // Return only styles that apply to this element
    return this._styles;
  }

  /**
   * Sets a local theme override for this UIX node.
   * When connected, style/theme processing runs immediately.
   * When disconnected, processing is deferred until reconnect.
   */
  set theme(theme: string | undefined) {
    if (this._theme === theme) return;
    this._theme = theme;
    if (!this.isConnected) {
      // Theme application needs a concrete target element (parent/host), so defer
      // processing until the node is connected and the DOM context is available.
      // Any previously applied local theme remains as-is while disconnected; once
      // reconnected, _process_styles() re-applies or clears local theming based
      // on the latest configured/inherited theme value.
      this._processStylesOnConnect = true;
      return;
    }
    this._process_styles(this.uix_input);
  }

  get theme(): string | undefined {
    return this._theme;
  }

  // Most callers intentionally refresh in the background. Returning the promise
  // lets lifecycle events wait for this source node's own connection pass.
  refresh(): Promise<void> {
    return this._connect();
  }

  cancelStyleChild() {
    this._cancel_style_child.forEach((cancel) => cancel());
    this._cancel_style_child = [];
  }

  _debug(...msg) {
    if (this.debug) console.log("UIX Debug:", ...msg);
  }

  private async _process_styles(stl) {
    let styles =
      typeof stl === "string" || stl === undefined ? { ".": stl ?? "" } : JSON.parse(JSON.stringify(stl));

    const localTheme = normalizeThemeName(this.theme);
    if (localTheme || this._themeAppliedByUix) {
      const styleHost = getThemeTargetElement(this);
      const applied = await applyFrontendThemeOnElement(styleHost, localTheme);
      this._themeAppliedByUix = applied && !!localTheme;
    }

    // Merge uix styles with theme styles
    const theme_styles = await get_theme(this);
    merge_deep(styles, theme_styles);

    // Merge theme macros (base) with card-level macros (override)
    const theme_macros = await get_theme_macros(this);
    this._fixed_macros = { ...theme_macros, ...this.macros };

    // Save processed styles
    this._fixed_styles = styles;

    // As _process_styles is async we may have disconnected before it completes
    // so check for connection before proceeding.
    // If not connected, set a flag to process styles on connect as they will not be fresh.
    if (!this.isConnected) {
      this._debug("Disconnected while (re)connecting:", 
        "type:",
        this.type
      );
      this._processStylesOnConnect = true;
      return;
    }
    // Await the source node's refresh so uix-theme-update follows its own
    // refresh cycle. It deliberately does not wait for a settled descendant DOM.
    await this.refresh();
  }

  private async _style_child(
    path: string,
    style,
    retries = 0
  ): Promise<Array<Promise<Uix>>> {
    const parent = this.parentElement || this.parentNode;
    const elements = await selectTree(parent, path, true);
    if (!elements || !elements.length) {
      if (retries > 5) throw new Error("NoElements");
      let timeout = new Promise((resolve, reject) => {
        setTimeout(resolve, retries * 100);
        this._cancel_style_child.push(reject);
      });
      await timeout.catch((e) => {
        throw new Error("Cancelled");
      });
      return this._style_child(path, style, retries + 1);
    }

    return [...elements].map(async (ch) => {
      const uix = await apply_uix(
        ch,
        `${this.type}-child`,
        {
          style,
          debug: this.debug,
          macros: this._fixed_macros,
          billets: this.billets,
        },
        this.variables,
        false
      );
      if (uix) uix.uix_parent = this;
      return uix;
    });
  }

  private async _connect() {
    const connectionGeneration = ++this._connectionGeneration;
    const styles = this._fixed_styles ?? {};

    const styleChildren = {};
    let thisStyle = "";
    let hasChildren = false;

    this._debug("(Re)connecting:",
      "type:",
      this.type,
      "to:",
      ...((this as any)?.parentNode?.host
      ? ["#shadow-root of:", (this as any)?.parentNode?.host]
      : [this.parentElement ?? this.parentNode]),
      );

    this.cancelStyleChild();

    // Go through each path in the styles
    for (const [key, value] of Object.entries(styles)) {
      if (key === ".") {
        if (typeof value === "string") thisStyle = value;
        else this._debug("Style of '.' must be a string: ", value);
      } else {
        hasChildren = true;
        styleChildren[key] = this._style_child(key, value).catch((e) => {
          if (e.message == "NoElements") {
            if (this.debug) {
              console.groupCollapsed("UIX found no elements");
              console.info(`Looked for ${key}`);
              console.info(this);
              console.groupEnd();
            }
            return;
          }
          if (e.message == "Cancelled") {
            if (this.debug) {
              console.groupCollapsed(
                "UIX style_child cancelled while looking for elements"
              );
              console.info(`Looked for ${key}`);
              console.info(this);
              console.groupEnd();
            }
            return;
          }
          throw e;
        });
      }
    }

    // Prune old child elements
    for (const key in this.uix_children) {
      if (!styleChildren[key]) {
        (await this.uix_children[key])?.forEach(
          async (ch) => await ch.then((uix) => (uix.styles = "")).catch(() => {})
        );
      }
    }
    // A newer pass or disconnect can occur while old children are awaited.
    if (!this.isConnected || connectionGeneration !== this._connectionGeneration) return;
    this.uix_children = styleChildren;
    this._observer.disconnect();
    this._stopWatchingWrapperUpdates();
    if (hasChildren) {
      const parentEl = this.parentElement ?? this.parentNode;
      if (parentEl) {
        // A nested card or badge can rebuild after selector retries have ended.
        // Capture it before Home Assistant's wrapper stops propagation.
        this._wrapperUpdateRoot = parentEl;
        parentEl.addEventListener("card-updated", this._onWrapperUpdated, { capture: true });
        parentEl.addEventListener("badge-updated", this._onWrapperUpdated, { capture: true });
        // Observe changes to the parent element to catch any changes
        if (this.debug) {
          this._debug("Observing for changes on:", parentEl);
        }
        this._observer.observe(parentEl, {
          childList: true,
        });
        if ((parentEl as any).host) {
          // If parent is a shadow root, also observe changes to the host
          if (this.debug) {
            this._debug("Observing for changes on:", (parentEl as any).host);
          }
          this._observer.observe((parentEl as any).host, {
            childList: true,
          });
        }
      }
    }

    // Process styles applicable to this card-mod element
    const macroStr = buildMacros(this._fixed_macros, thisStyle);
    const billetStr = buildBillets(this.billets, macroStr + thisStyle);
    if (this._styles === thisStyle && !this.dynamicVariablesHaveChanged && this._macro_string === macroStr && this._billet_string === billetStr) return;
    this._styles = thisStyle;
    this._macro_string = macroStr;
    this._billet_string = billetStr;
    this.dynamicVariablesHaveChanged = false;

    if (hasTemplate(this._styles)) {
      this._renderer = this._renderer || this._style_rendered.bind(this);
      bind_template(this._renderer, `${macroStr}${billetStr}${this._styles}`, this.variables);
    } else {
      this._style_rendered(this._styles || "");
    }

  }

  private async _disconnect() {
    this._connectionGeneration += 1;
    this._observer.disconnect();
    this._stopWatchingWrapperUpdates();
    this._styles = "";
    this.cancelStyleChild();
    await unbind_template(this._renderer);
    if (this.uix_parent) {
      if (this.uix_parent?.isConnected) {
        this.uix_parent.refresh?.();
      } else {
        this.uix_parent._processStylesOnConnect = true;
      }
    }
  }

  private _style_rendered(result: string) {
    if (this._rendered_styles !== result) this._rendered_styles = result;
    // This event is listened for by icons
    this.dispatchEvent(new CustomEvent("uix-styles-update", { detail: { uix_node: this }, bubbles: true, composed: true }));
  }

  createRenderRoot() {
    return this;
  }

  render() {
    return html`
      <style>
        ${this._rendered_styles}
      </style>
    `;
  }
}

if (!customElements.get("uix-node")) {
  customElements.define("uix-node", Uix);
  console.groupCollapsed(
    `%c💡 UIX ${pjson.version} IS INSTALLED 💡${isFramePanel() ? ` for ${getFramePanelName() ?? "unknown"}` : ""}`,
    'color: white; background-color: #CE3226; padding: 2px 5px; font-weight: bold; border-radius: 5px;',
  );
  console.log('Documentation:', 'https://uix.lf.technology/');
  console.groupEnd();
  window.dispatchEvent(new Event("uix-bootstrap"));
}
(async () => {
  // Wait for scoped customElements registry to be set up
  // and then redefine uix-node if necessary
  // otherwise the customElements registry uix-node is defined in
  // may get overwritten by the polyfill if uix-node is loaded as a module
  let baseElementName: string | undefined = undefined;
  if (isFramePanel()) {
    const frameRoots = window.uixFrameOptions?.roots || [];
    while (!baseElementName) {
      const roots = frameRoots
        .map((selector) => document.querySelector(selector))
        .filter(Boolean) as Element[];
      const root = roots.find((element) => element.localName.includes("-"));
      if (root) {
        baseElementName = root.localName;
        break;
      }

      // A configured non-custom root (for example body) has no scoped
      // registry to protect. Do not infer an element name from the theme slug.
      if (roots.length || window.uixFrameOptions) return;

      baseElementName = getCustomPanelName() || undefined;
    }
  } else {
    baseElementName = "home-assistant";
  }
  if (!baseElementName) return;
  while (customElements.get(baseElementName) === undefined)
    await new Promise((resolve) => window.setTimeout(resolve, 100));

  if (!customElements.get("uix-node")) {
    customElements.define("uix-node", Uix);
  }
})();

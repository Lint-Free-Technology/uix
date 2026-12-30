import { hass, provideHass, isEmbeddedPanel, getCustomPanelName } from "./hass";
import { selectTree } from "./selecttree";

var PanelState: Promise<any> | null = null;
var LastDispatchedPanelState: string | null = null;
var ResolvedPanelState: any | null = null;

function _panelStateKey(panelState: any): string {
  const key: { panel: any; hash?: string } = {
    panel: panelState?.panel || {},
  };
  if (panelState?.hash !== undefined) {
    key.hash = panelState?.hash || "";
  }
  return JSON.stringify(key);
}

async function _getPanel(document) {
  let _panel = await _getPanel(document);
  // The resolver can temporarily contain a loading screen instead of a panel.
  // Wait for it to be replaced before capturing template variables.
  while (_panel === null || _panel?.localName === "hass-loading-screen") {
    await new Promise((resolve) => setTimeout(resolve, 100));
    _panel = await _getPanel(document);
  }
  return _panel;

  async function _getPanel(document) {
    let panel = await selectTree(
      document,
      "home-assistant $ home-assistant-main $ partial-panel-resolver>*"
    );
    if (!panel) {
      panel = await selectTree(document, "hc-main $ hc-lovelace");
    }
    if (!panel) {
      panel = await selectTree(document, "hc-main $ hc-lovelace");
    }
    if (!panel && isEmbeddedPanel()) {
      const customPanelName = getCustomPanelName();
      if (customPanelName) {
        panel = await selectTree(document, getCustomPanelName());
      } else {
        panel = undefined;
      }
    }
    return panel;
  }
}

function _getPanelNameTranslationKey(panel) {
  if (panel?.url_path === "lovelace") {
    return "panel.states" as const;
  }

  if (panel?.url_path === "profile") {
    return "panel.profile" as const;
  }

  return `panel.${panel?.title}` as const;
}

function _panelTitle(panel, hs) {
  if (hs?.localize) {
    const translationKey = _getPanelNameTranslationKey(panel.panel);
    return hs.localize(translationKey) || panel.panel?.title || "";
  }
  return panel?.panel?.title || "";
}

function _panelAttributes(panel, hs) {
  return {
    panelTitle: _panelTitle(panel, hs),
    panelUrlPath: panel?.route?.prefix?.replace(/^\/|\/$/g, "") || "",
    panelComponentName: panel?.panel?.component_name || "",
    panelIcon: panel?.panel?.icon || "",
    panelNarrow: panel?.narrow || false,
    panelRequireAdmin: panel?.panel?.require_admin || false,
  };
}

async function _viewAttributes(panel, hs) {
  if (panel?.panel?.component_name !== "lovelace") {
    const theme = hs?.themes?.theme;
    return {
      viewTitle: "",
      viewUrlPath: panel?.route?.path?.replace(/^\/|\/$/g, "") || "",
      viewNarrow: panel?.narrow || false,
      theme: undefined,
      globalTheme: theme,
    };
  }
  let cnt = 0;
  while (!panel.shadowRoot?.querySelector("hui-root") && cnt < 100) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    cnt++;
  }
  const lovelace = panel.shadowRoot?.querySelector("hui-root");
  if (!lovelace) return { globalTheme: hs?.themes?.theme };
  const _curView = lovelace._curView || 0;
  const theme = lovelace.config?.views?.[_curView]?.theme || undefined;
  const globalTheme = hs?.themes?.theme || undefined;
  return {
    viewTitle: lovelace.config?.views?.[_curView]?.title || "",
    viewUrlPath: lovelace.config?.views?.[_curView]?.path || `${_curView}`,
    viewNarrow: lovelace.narrow || false,
    theme: theme,
    globalTheme: globalTheme,
  };
}

async function _current_panel_state() {
  const coordinator = (window as any).uixCoordinator;
  const includeHash = !coordinator?.disableHashTemplateVariable;
  const panel = await _getPanel(document);
  if (!panel) {
    return {
      panel: {}
    };
  }
  const hs = await hass();
  const panelAttributes = _panelAttributes(panel, hs);
  const viewAttributes = await _viewAttributes(panel, hs);
  const fullTitle = [];
  if (panelAttributes.panelTitle) {
    fullTitle.push(panelAttributes.panelTitle);
  }
  if (viewAttributes.viewTitle) {
    fullTitle.push(viewAttributes.viewTitle);
  }
  const fullUrlPath = [];
  if (panelAttributes.panelUrlPath) {
    fullUrlPath.push(panelAttributes.panelUrlPath);
  }
  if (viewAttributes.viewUrlPath) {
    fullUrlPath.push(viewAttributes.viewUrlPath);
  }
  const panelState: any = {
    panel: {
      title: fullTitle.join(" - "),
      fullUrlPath: fullUrlPath.join("/"),
      ...panelAttributes,
      ...viewAttributes,
    },
  };
  if (includeHash) {
    panelState.hash = location.hash.substr(1) || "";
  }
  return panelState;
}

function _panelPathMatchesBrowser(browserPath: string, panelState: any): boolean {
  const panelPath = panelState.panel.fullUrlPath.toLowerCase();
  const panelRootPath = panelState.panel.panelUrlPath.toLowerCase();
  return browserPath === panelPath || browserPath === panelRootPath;
}

function _panel_state_update() {
  const update = async () => {
    var panelState = await _current_panel_state();
    if (!panelState.panel.fullUrlPath) {
      return panelState;
    }
    var browserPath = window.location.pathname.slice(1).toLowerCase();
    var panelPath = panelState.panel.fullUrlPath.toLowerCase();
    let retry = 0;
    while (!_panelPathMatchesBrowser(browserPath, panelState) && retry++ < 200) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      panelState = await _current_panel_state();
      browserPath = window.location.pathname.slice(1).toLowerCase();
      panelPath = panelState.panel.fullUrlPath.toLowerCase();
    }
    if (!_panelPathMatchesBrowser(browserPath, panelState)) {
      console.groupCollapsed(
        "UIX: cannot resolve Panel information after 2s."
      );
      console.log("Browser path:", browserPath);
      console.log("Panel path:", panelPath);
      console.log("Final panel state:", panelState);
      console.groupEnd();
    }
    return panelState;
  };
  PanelState = new Promise((resolve) => resolve(update()));
}

function _refresh_panel_state(dispatchOnChange = true) {
  _panel_state_update();
  const pending = PanelState;
  pending.then((panelState) => {
    if (pending !== PanelState) return;
    ResolvedPanelState = panelState;
    const panelStateKey = _panelStateKey(panelState);
    const changed = panelStateKey !== LastDispatchedPanelState;
    if (dispatchOnChange && changed) {
      LastDispatchedPanelState = panelStateKey;
      document.dispatchEvent(
        new CustomEvent("uix-update", { detail: { variablesChanged: true } })
      );
    } else if (LastDispatchedPanelState === null) {
      LastDispatchedPanelState = panelStateKey;
    }
  });
}

export function getPanelState(): Promise<any> {
  if (!PanelState) {
    _panel_state_update();
    const pending = PanelState;
    pending.then((panelState) => {
      if (pending !== PanelState) return;
      ResolvedPanelState = panelState;
      LastDispatchedPanelState = _panelStateKey(panelState);
    });
  }
  return PanelState as Promise<any>;
}

/** Return the latest panel context without waiting for Lovelace to render. */
export function getKnownPanelState(): any {
  if (ResolvedPanelState) return ResolvedPanelState;
  const coordinator = (window as any).uixCoordinator;
  return {
    panel: {},
    ...(coordinator?.disableHashTemplateVariable ? {} : { hash: location.hash.substr(1) || "" }),
  };
}

window.addEventListener("uix-bootstrap", async (ev: Event) => {
  ev.stopPropagation();
  let previousTheme: any;
  let previousLocalize: any;
  let initialized = false;
  const updateHass = (value) => {
    if (!value) return;
    const theme = value.themes?.theme;
    const localize = value.localize;
    const changed = initialized && (theme !== previousTheme || localize !== previousLocalize);
    initialized = true;
    previousTheme = theme;
    previousLocalize = localize;
    if (changed && PanelState) _refresh_panel_state(true);
  };
  if (window.uixFrameOptions) {
    window.addEventListener("uix-frame-context-update", () => updateHass(window.uixFrameOptions?.hass));
    updateHass(window.uixFrameOptions.hass);
  } else {
    void provideHass({ set hass(value) { updateHass(value); } })
      .catch((error) => console.error("UIX: Unable to watch panel context", error));
  }
  const onPanelLocationChange = () => _refresh_panel_state(true);
  ["popstate", "location-changed", "historystatechanged"].forEach((event) => {
    window.addEventListener(event, onPanelLocationChange);
  });
  const coordinator = (window as any).uixCoordinator;
  coordinator?.addEventListener("uix-config-update", () => {
    const dispatchOnChange = LastDispatchedPanelState !== null;
    _refresh_panel_state(dispatchOnChange);
  });
  (function() {
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function(...args) {
      const ret = originalPushState.apply(this, args);
      window.dispatchEvent(new Event("historystatechanged"));
      return ret;
    };

    history.replaceState = function(...args) {
      const ret = originalReplaceState.apply(this, args);
      window.dispatchEvent(new Event("historystatechanged"));
      return ret;
    };
  })();
});

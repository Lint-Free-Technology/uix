import { patch_element } from "../helpers/patch_function";
import { ModdedElement, apply_uix } from "../helpers/apply_uix";
import { setupFrameRuntime, type UixFrameOptions, updateFrameRuntimeHass } from "../frame/frame-api";
import { selectTree } from "../helpers/selecttree";
import { provideHass } from "../helpers/hass";

const appFrames = new Map<any, { iframe: HTMLIFrameElement; options: UixFrameOptions }>();
let currentHass: any;
let watchingHass = false;

function refreshAppFrame(iframe: HTMLIFrameElement, options: UixFrameOptions) {
  if (!currentHass) return;
  updateFrameRuntimeHass(iframe, options, currentHass);
  if ((iframe as any)._uixFrameSetup) return;
  (iframe as any)._uixFrameSetup = true;
  setupFrameRuntime(iframe, options);
}

function watchAppFrameHass() {
  if (watchingHass) return;
  watchingHass = true;
  void provideHass({
    set hass(value) {
      if (!value?.connection) return;
      currentHass = value;
      for (const { iframe, options } of appFrames.values()) {
        refreshAppFrame(iframe, options);
      }
    },
  }).catch((error) => {
    watchingHass = false;
    console.error("UIX: Unable to watch app frame state", error);
  });
}

export function appThemeTypes(slug: string): string[] {
  if (!slug) return [];
  const independent = slug.replace(/^(?:core|local|[0-9a-f]{8})_/, "");
  return independent === slug ? [slug] : [slug, independent];
}

export function appPanelSlug(panel: any): string | undefined {
  const configuredSlug = panel.panel?.config?.addon || panel.panel?.config?.slug;
  if (configuredSlug) return configuredSlug;

  const [firstSegment, secondSegment] = panel.route?.path?.split("/").filter(Boolean) || [];
  // Home Assistant has used both `/app/<slug>` and `/<slug>` routes for
  // generic app panels. Preserve the former while accepting the current
  // direct route used when no panel config is supplied.
  return firstSegment === "app" ? secondSegment : firstSegment;
}

/*
Patch ha-panel-app for theme styling.

The `app` target styles the Home Assistant host. A separate, internal frame
runtime styles same-origin iframe content by add-on slug; it does not expose
the host target to the frame or conflate the two user-facing concepts.
*/

function applyAppPanelUix(panel: any) {
  apply_uix(panel, "app", { prepend: true });

  const coordinator = (window as any).uixCoordinator;
  if (!coordinator?.styleFramePanels) {
    if (!(panel as any)._uixFrameConfigListener && coordinator?.addEventListener) {
      const onConfigUpdate = () => {
        if (!coordinator.styleFramePanels) return;
        coordinator.removeEventListener?.("uix-config-update", onConfigUpdate);
        delete (panel as any)._uixFrameConfigListener;
        applyAppPanelUix(panel);
      };
      (panel as any)._uixFrameConfigListener = onConfigUpdate;
      coordinator.addEventListener("uix-config-update", onConfigUpdate);
    }
    return;
  }
  const slug = appPanelSlug(panel);

  const setupIframe = (iframe: HTMLIFrameElement) => {
    if (!slug) return;
    const frameOptions: UixFrameOptions = (iframe as any)._uixFrameOptions || {
      roots: ["home-assistant", "hc-main", "body"],
      themeTypes: appThemeTypes(slug),
    };
    frameOptions.themeTypes = appThemeTypes(slug);
    (iframe as any)._uixFrameOptions = frameOptions;
    appFrames.set(panel, { iframe, options: frameOptions });
    watchAppFrameHass();
    refreshAppFrame(iframe, frameOptions);
  };

  const iframe = panel.shadowRoot?.querySelector("iframe") as HTMLIFrameElement | null;
  if (iframe) {
    setupIframe(iframe);
    return;
  }

  // App panels can update before their iframe is attached. Keep watching the
  // panel briefly so the frame still receives its loader and navigation hook.
  if (!(panel as any)._uixFrameObserver && panel.shadowRoot) {
    const observer = new MutationObserver(() => {
      const iframe = panel.shadowRoot?.querySelector("iframe") as HTMLIFrameElement | null;
      if (!iframe) return;
      observer.disconnect();
      delete (panel as any)._uixFrameObserver;
      setupIframe(iframe);
    });
    (panel as any)._uixFrameObserver = observer;
    observer.observe(panel.shadowRoot, { childList: true, subtree: true });
    window.setTimeout(() => {
      observer.disconnect();
      if ((panel as any)._uixFrameObserver === observer) {
        delete (panel as any)._uixFrameObserver;
      }
    }, 10000);
  }
}

async function applyActiveAppPanelUix() {
  const panelPaths = [
    "home-assistant $ home-assistant-main $ partial-panel-resolver>*",
    "hc-main $ ha-panel-app",
  ];
  for (let retry = 0; retry < 100; retry++) {
    for (const path of panelPaths) {
      const panel = await selectTree(document, path);
      if (panel?.localName === "ha-panel-app") {
        applyAppPanelUix(panel);
        return;
      }
    }
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  }
}

@patch_element("ha-panel-app", () => void applyActiveAppPanelUix())
class HaPanelAppPatch extends ModdedElement {
  declare _uixFrameObserver?: MutationObserver;
  declare _uixFrameConfigListener?: () => void;

  disconnectedCallback(_orig?: (...args: any[]) => void, ...args: any[]) {
    appFrames.delete(this);
    this._uixFrameObserver?.disconnect();
    delete this._uixFrameObserver;
    if (this._uixFrameConfigListener) {
      (window as any).uixCoordinator?.removeEventListener?.("uix-config-update", this._uixFrameConfigListener);
      delete this._uixFrameConfigListener;
    }
    _orig?.(...args);
  }

  updated(_orig, ...args) {
    _orig?.(...args);
    applyAppPanelUix(this);
  }
}

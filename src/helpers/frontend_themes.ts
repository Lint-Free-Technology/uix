import { hass } from "./hass";

interface HuiViewContainerSurrogate extends HTMLElement {
  _applyTheme: () => void;
}

export interface ThemeElement extends HTMLElement {
  hass?: any;
  theme?: string;
  updateComplete?: Promise<unknown>;
}

let huiViewContainerSurrogate: HuiViewContainerSurrogate | undefined = undefined;

export async function applyFrontendThemeOnElement(
  element: ThemeElement,
  selectedTheme?: string,
): Promise<boolean> {
  if (!element) return false;

  const hs = await hass();
  if (!hs?.themes) return false;

  try {
    if (!huiViewContainerSurrogate && customElements.get("hui-view-container")) {
      huiViewContainerSurrogate = document.createElement("hui-view-container") as HuiViewContainerSurrogate;
    }
    
    // If hui-view-container is not available then we are not on a dashboard so applying theme is not possible
    // This is expected as themes are only applied on dashboard views and not on other views
    if (!huiViewContainerSurrogate) return false;

    // Must wait for the element to be updated so hass is available on the element before applying theme
    await element.updateComplete;

    // Home Assistant 2027.1 reads _themes in the borrowed method.
    element.theme = selectedTheme;
    const hassDescriptor =
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "hass") ||
      Object.getOwnPropertyDescriptor(element, "hass");

    if (hassDescriptor?.set && !hassDescriptor.get) {
      let currentHass = hs;
      const originalSetter = hassDescriptor.set.bind(element);

      Object.defineProperty(element, "hass", {
        configurable: true,
        enumerable: hassDescriptor.enumerable ?? true,
        get: () => currentHass,
        set: (value) => {
          currentHass = value;
          originalSetter(value);
        },
      });

      element.hass = hs;
    } else if (!element.hass) {
      element.hass = hs;
    }
    const themesDescriptor = Object.getOwnPropertyDescriptor(element, "_themes");
    if (themesDescriptor && !themesDescriptor.configurable) {
      if (!("value" in themesDescriptor) || !themesDescriptor.writable) {
        throw new Error("Cannot temporarily provide themes to the target element");
      }
      Object.defineProperty(element, "_themes", { value: hs.themes });
    } else {
      Object.defineProperty(element, "_themes", {
        value: hs.themes,
        writable: true,
        configurable: true,
      });
    }
    try {
      huiViewContainerSurrogate._applyTheme.call(element);
    } finally {
      if (themesDescriptor) {
        Object.defineProperty(element, "_themes", themesDescriptor);
      } else {
        delete (element as ThemeElement & { _themes?: any })._themes;
      }
    }
    return true;
  } catch (e) {
    console.error("UIX: Error applying local theme on element:", element, e);
    return false;
  }
}

import { hass, isFramePanel, provideHass } from "./helpers/hass";
import { Unpromise } from "@watchable/unpromise";
import { ThemeFonts } from "./helpers/theme-fonts";
import { ThemeMediaSource } from "./helpers/theme-media-source";

const themeFonts = new ThemeFonts();
const themeMediaSource = new ThemeMediaSource();

function refresh_theme() {
  void hass().then((hs) => { themeFonts.update(hs?.themes, true); themeMediaSource.update(hs?.themes); });
  document.dispatchEvent(
    new CustomEvent("uix-update", { detail: { reason: "theme" } })
  );
}

const bases = [
  customElements.whenDefined("home-assistant"),
  customElements.whenDefined("hc-main"),
];
const watchThemes = () => {
  window.setTimeout(async () => {
    const hs = await hass();
    while (!hs) {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
    }
    themeFonts.update(hs.themes);
    themeMediaSource.update(hs.themes);
    // Also follow automatic light/dark changes and backend-selected themes,
    // which do not necessarily emit the frontend settheme event.
    let previousThemes = hs.themes;
    let previousConnected = hs.connected;
    void provideHass({
      set hass(value) {
        if (value?.connected && !previousConnected) themeMediaSource.refresh();
        previousConnected = value?.connected;
        if (value?.themes === previousThemes) return;
        previousThemes = value?.themes;
        themeFonts.update(previousThemes);
        themeMediaSource.update(previousThemes);
      },
    });
    hs.connection.subscribeEvents(() => {
      window.setTimeout(refresh_theme, 500);
    }, "themes_updated");
    document
      .querySelector("home-assistant")
      ?.addEventListener("settheme", refresh_theme);

    document
      .querySelector("hc-main")
      ?.addEventListener("settheme", refresh_theme);

    window.addEventListener("uix-frame-hass-update", refresh_theme);

  }, 1000);
};

if (isFramePanel()) {
  watchThemes();
} else {
  Unpromise.race(bases).then(watchThemes);
}

export function themesReady(): Promise<void> {
  function _themesReady(hass): boolean {
    // Themes are ready when themes exist and a theme is selected
    return hass?.themes && hass?.themes.themes && hass?.themes.theme;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    (async () => {
      const hs = await hass();
      if (_themesReady(hs)) {
        settled = true;
        resolve();
        return;
      }
      const id = window.setInterval(async () => {
        const hs = await hass();
        if (_themesReady(hs)) {
          if (!settled) {
            settled = true;
            clearInterval(id);
            clearTimeout(timeoutId);
            resolve();
          }
        }
      }, 500);
      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          clearInterval(id);
          reject(
            new Error("UIX: themesReady: Timeout waiting for themes to become ready")
          );
        }
      }, 30000); // 30 seconds
    })();
  });
}

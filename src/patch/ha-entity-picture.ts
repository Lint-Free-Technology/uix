import { apply_uix, ModdedElement } from "../helpers/apply_uix";
import { patch_element, patch_getter } from "../helpers/patch_function";
import { nextAnimationFrame, UIX_PATCH_DEBOUNCE_MS } from "../helpers/raf";
import { Uix } from "../uix";
import { readMediaSourceCssValue } from "../helpers/theme-media-source";

/*
Patch badge/marker elements to consider the following variable:
--uix-image-for-<entity_id_with_dots_as_underscores>

e.g. to override the background image for person.jim:
  --uix-image-for-person_jim: url('/local/photo.jpg')

If the element is for that entity, the replacement will take place.
If not, it is ignored.

Supported elements:
- ha-entity-marker
- ha-tile-icon
- ha-state-badge
- ha-user-badge
- ha-person-badge
- hui-entity-badge
*/

const getEntityId = (el: any): string | null => {
  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case "ha-tile-icon":
      // Entity ID is on ha-tile-card
      const parentCard = el.closest("ha-card")?.parentNode?.host;
      return parentCard?._config?.entity || null;
    case "state-badge":
      return el.stateObj?.entity_id || null;
    case "ha-entity-marker":
      return el.entityId || null;
    case "ha-user-badge":
      const userId = el.user?.id;
      const entity = Object.values(el._personStates ?? {}).find(
        (entity) => (entity as any).attributes.user_id === userId
      );
      return (entity as any)?.entity_id || null;
    case "ha-person-badge":
      return el.person?.id ? `person.${el.person.id}` : null;
    case "hui-entity-badge":
      return (el.config ?? el._config)?.entity || null;
  }
};

type EntityPictureOverrides = Map<string, string>;
type EntityPictureElement = HTMLElement & {
  _uixOriginalEntityPicture?: string | false;
};

const getParentMap = (el: any): any | null => {
  const map = el.closest?.("#map");
  const haMap = (map?.parentNode as any)?.host;
  return haMap?.tagName?.toLowerCase() === "ha-map" ? haMap : null;
};

const getMapImageOverride = (el: any): string | undefined => {
  const entityId = getEntityId(el);
  if (!entityId) return undefined;
  const overrides = getParentMap(el)?._uixEntityPictureOverrides as EntityPictureOverrides | undefined;
  return overrides?.get(entityId);
};

const refreshMapMarkers = (haMap: any, entityId: string): void => {
  const markers = haMap.shadowRoot?.querySelectorAll?.("ha-entity-marker") ?? [];
  for (const marker of markers) {
    if (marker.entityId === entityId) marker.requestUpdate?.();
  }
};

const cacheMapImageOverride = (el: any, imageUrl: string | null): void => {
  if (el.tagName.toLowerCase() !== "ha-entity-marker") return;

  const entityId = getEntityId(el);
  const haMap = getParentMap(el);
  if (!entityId || !haMap) return;

  const overrides: EntityPictureOverrides | undefined = haMap._uixEntityPictureOverrides;
  if (imageUrl) {
    if (overrides?.get(entityId) === imageUrl) return;
    const imageOverrides = overrides ?? (haMap._uixEntityPictureOverrides = new Map());
    imageOverrides.set(entityId, imageUrl);
  } else if (overrides?.has(entityId)) {
    overrides.delete(entityId);
  } else {
    return;
  }

  refreshMapMarkers(haMap, entityId);
};

const subscribeImageVars = (el, imageVars: { imageVar: string }) => {
  // Subscription happens when updating so clear any debounced updates
  if (el._uixImageForEntityDebounce) {
    clearTimeout(el._uixImageForEntityDebounce);
    el._uixImageForEntityDebounce = undefined;
  }
  if (el._uixImageVars?.imageVar === imageVars.imageVar) return;
  const uixCoordinator = (window as any)?.uixCoordinator;
  if (!uixCoordinator) return;
  if (!uixCoordinator._registerImageForEntityCallback || !uixCoordinator._unregisterImageForEntityCallback) return;
  if (el._uixImageVars?.imageVar) {
    uixCoordinator._unregisterImageForEntityCallback(el, el._uixImageVars.imageVar);
  }
  el._uixImageVars = imageVars;
  uixCoordinator._registerImageForEntityCallback(el, imageVars.imageVar, () => {
    updateImageDebounced(el);
  });
};

const applyImage = (el: any, imageUrl: string | null): void => {
  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case "ha-tile-icon": {
      const haStateIcon = el.querySelector("ha-state-icon");
      if (imageUrl) {
        el._uix_replaced_image = el._uix_replaced_image ?? el.imageUrl ?? false;
        el.imageUrl = imageUrl;
        if (haStateIcon) {
          haStateIcon.style.display = "none";
          haStateIcon.style.visibility = "hidden";
          haStateIcon.setAttribute("slot", "none");
        }
      } else if (el._uix_replaced_image !== undefined) {
        el.imageUrl = el._uix_replaced_image ? el._uix_replaced_image : undefined;
        delete el._uix_replaced_image;
        if (haStateIcon) {
          haStateIcon.style.display = "";
          haStateIcon.style.visibility = "";
          haStateIcon.setAttribute("slot", "icon");
        }
      }
      break;
    }
    case "state-badge":
      if (imageUrl) {
        el._uix_replaced_image = el._uix_replaced_image ?? el.overrideImage ?? false;
        el.overrideImage = imageUrl;
      } else if (el._uix_replaced_image !== undefined) {
        el.overrideImage = el._uix_replaced_image ? el._uix_replaced_image : undefined;
        delete el._uix_replaced_image;
      }
      break;
    case "ha-entity-marker":
      if (imageUrl) {
        // Reading entityPicture can populate _uixOriginalEntityPicture when a
        // marker is served from the map-level override cache.
        const entityPicture = el.entityPicture;
        el._uix_replaced_image = el._uix_replaced_image
          ?? el._uixOriginalEntityPicture
          ?? entityPicture
          ?? false;
        el.entityPicture = imageUrl;
      } else {
        if (el._uix_replaced_image !== undefined) {
          el.entityPicture = el._uix_replaced_image ? el._uix_replaced_image : undefined;
          delete el._uix_replaced_image;
        }
        delete el._uixOriginalEntityPicture;
      }
      break;
    case "ha-user-badge":
    case "ha-person-badge":
      const pictureEl = el.shadowRoot?.querySelector(".picture");
      if (pictureEl) {
        if (imageUrl) {
          let imageEL = el.shadowRoot?.querySelector(".picture.uix-image");
          if (!imageEL) {
            imageEL = document.createElement("div");
            imageEL?.classList.add("picture", "uix-image");
            el.shadowRoot?.prepend(imageEL);
          } 
          if (imageEL) {
            imageEL.style.backgroundImage = `url(${imageUrl})`;
          }
          let style = el.shadowRoot?.querySelector("#uix-image");
          if (!style) {
            style = document.createElement("style");
            style.id = "uix-image";
            style.textContent = `.picture:not(.uix-image) { display: none !important; }`;
            el.shadowRoot?.prepend(style);
          }
        } else {
          const imageEL = el.shadowRoot?.querySelector(".picture.uix-image");
          if (imageEL) {
            imageEL.remove();
          }
          const style = el.shadowRoot?.querySelector("#uix-image");
          if (style) {
            style.remove();
          }
        }
      }
      break;
    case "hui-entity-badge":
      const config = el.config ?? el._config;
      const imageOverride = config?.show_icon && config?.show_entity_picture ? imageUrl : null;
      const haBadge = el.shadowRoot?.querySelector("ha-badge");
      if (haBadge && imageOverride) {
        let imageEL = el.shadowRoot?.querySelector("img.uix-image");
        if (!imageEL) {
          imageEL = document.createElement("img");
          imageEL.classList.add("uix-image");
          imageEL.setAttribute("slot", "icon");
          imageEL.setAttribute("aria-hidden", "");
          haBadge.append(imageEL);
        }
        imageEL.src = imageOverride;

        let style = el.shadowRoot?.querySelector("#uix-image");
        if (!style) {
          style = document.createElement("style");
          style.id = "uix-image";
          style.textContent = "ha-badge > img:not(.uix-image), ha-badge > ha-state-icon { display: none !important; }";
          el.shadowRoot?.prepend(style);
        }
      } else if (haBadge) {
        el.shadowRoot?.querySelector("img.uix-image")?.remove();
        el.shadowRoot?.querySelector("#uix-image")?.remove();
      }
      break;
  }
};

const updateImageDebounced = (el) => {
  if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
  if (!el.isConnected) return;
  if (el._uixImageForEntityDebounce) return;
  el._uixImageForEntityDebounce = setTimeout(() => {
    el._uixImageForEntityDebounce = undefined;
    if (!el.isConnected) return;
    el._uixImagePending = true;
    try {
      updateImage(el);
    } finally {
      el._uixImagePending = false;
    }
  }, UIX_PATCH_DEBOUNCE_MS);
};

const updateImage = (el: any): void => {
  if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
  const styles = window.getComputedStyle(el);
  let imagePath = styles.getPropertyValue(`--uix-image`).trim();
  if (!imagePath) {
    const entityId = getEntityId(el);
    if (entityId) {
      const slug = entityId.replace(/\./g, "_");
      const imageVar = `--uix-image-for-${slug}`;
      imagePath = styles.getPropertyValue(imageVar).trim();
      if (imagePath) {
        subscribeImageVars(el, { imageVar });
      }
    }
  }
  imagePath = readMediaSourceCssValue(imagePath);
  const imageUrl = imagePath ? (document.querySelector("home-assistant") as any)?.hass?.hassUrl(imagePath) : null;
  applyImage(el, imageUrl);
  cacheMapImageOverride(el, imageUrl);
};

const bindUix = async (el: any) => {
  el._uixMediaSourceCallback ??= () => updateImageDebounced(el);
  if (!el._uixMediaSourceLifecycle && typeof el.addController === "function") {
    el._uixMediaSourceLifecycle = {
      hostConnected: () => {
        (window as any).uixCoordinator?._registerMediaSourceImageCallback?.(el, el._uixMediaSourceCallback);
        updateImageDebounced(el);
      },
      hostDisconnected: () => disconnectImage(el),
    };
    el.addController(el._uixMediaSourceLifecycle);
  }
  if (!el.isConnected) return;
  const coordinator = (window as any).uixCoordinator;
  coordinator?._registerMediaSourceImageCallback?.(el, el._uixMediaSourceCallback);
  // Coalesce: if a bindUix run is already in progress for this element, skip
  if (el._bindUixPending) return;
  el._bindUixPending = true;
  try {
    // Wait for next animation frame before computing styles: batches reflow reads
    await nextAnimationFrame();

    if (!el.isConnected) return;

    updateImage(el);
    el._boundUixImage = el._boundUixImage ?? new Set();
    const newUix = await findParentUix(el);

    if (!el.isConnected) return;

    for (const uix of newUix) {
      if (el._boundUixImage.has(uix)) continue;

      uix.addEventListener("uix-styles-update", async () => {
        // Coalesce rapid style-update events to a single update per frame
        if (el._uixImagePending) return;
        el._uixImagePending = true;
        try {
          await uix.updateComplete;
          await nextAnimationFrame();
          if (el.isConnected) updateImage(el);
        } finally {
          el._uixImagePending = false;
        }
      });
      el._boundUixImage.add(uix);
    }
  } finally {
    el._bindUixPending = false;
  }

  // Find uix elements created later, increased interval
  if (el.isConnected && el.uix_image_retries < 5) {
    el.uix_image_retries++;
    window.setTimeout(() => bindUix(el), 250 * el.uix_image_retries);
  }
};

function disconnectImage(el: any): void {
  (window as any).uixCoordinator?._unregisterMediaSourceImageCallback?.(el);
  clearTimeout(el._bindUixDebounce);
  clearTimeout(el._uixImageForEntityDebounce);
  el._uixImageForEntityDebounce = undefined;
}

@patch_element("ha-entity-marker", (cls) => {
  patch_getter(
    cls.prototype,
    "entityPicture",
    function (this: EntityPictureElement, original: () => string | undefined) {
      const originalPicture = original?.();
      if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) {
        return originalPicture;
      }
      const imageOverride = getMapImageOverride(this);
      if (imageOverride) {
        this._uixOriginalEntityPicture = originalPicture ?? false;
        return imageOverride;
      }
      delete this._uixOriginalEntityPicture;
      return originalPicture;
    }
  );
})
class HaEntityMarkerPatch extends ModdedElement {
  entityId;
  entityColor;
  entityName;
  entityUnit;
  entityPicture;
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => this._applyUix().then(() => bindUix(this)), UIX_PATCH_DEBOUNCE_MS);
  }
  async _applyUix() {
    const entityId = this.entityId;
    if (!entityId) return;
    const map = this.closest("#map");
    if (!map || !map.parentNode) return;
    const haMap = (map.parentNode as any)?.host;
    if (!haMap || haMap.tagName.toLowerCase() !== "ha-map") return;
    const huiMapCard = ((haMap.closest("ha-card") as Element)?.parentNode as any)?.host;
    let entityConfig;
    if (huiMapCard?.tagName.toLowerCase() === "hui-map-card") {
       const config = (huiMapCard as any).config ?? (huiMapCard as any)._config;
       entityConfig = config?.entities?.find((e) => {
        if (typeof e === "string") return e === entityId;
        return e.entity === entityId;
      });
    }
    const variables = { marker: {} };
    variables.marker['entityId'] = this.entityId;
    variables.marker['entityColor'] = this.entityColor;
    variables.marker['entityName'] = this.entityName;
    variables.marker['entityUnit'] = this.entityUnit;
    variables.marker['entityPicture'] = this.entityPicture;
    if (entityConfig) variables['config'] = entityConfig;
    await apply_uix(
      this, 
      "entity-marker", 
      entityConfig ? (entityConfig?.uix ?? entityConfig?.card_mod) : undefined, 
      variables, 
      true,
      "type-entity-marker"
    );
  }
}

@patch_element("ha-tile-icon")
class HaTileIconPatch extends ModdedElement {
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => bindUix(this), UIX_PATCH_DEBOUNCE_MS);
  }
}

@patch_element("state-badge")
class HaStateBadgePatch extends ModdedElement {
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => bindUix(this), UIX_PATCH_DEBOUNCE_MS);
  }
}

@patch_element("ha-user-badge")
class HaUserBadgePatch extends ModdedElement {
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => bindUix(this), UIX_PATCH_DEBOUNCE_MS);
  }
}

@patch_element("ha-person-badge")
class HaPersonBadgePatch extends ModdedElement {
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => bindUix(this), UIX_PATCH_DEBOUNCE_MS);
  }
}

@patch_element("hui-entity-badge")
class HuiEntityBadgePatch extends ModdedElement {
  uix_image_retries = 0;
  _bindUixDebounce: ReturnType<typeof setTimeout> | undefined = undefined;
  updated(_orig, ...args) {
    _orig?.(...args);
    if ((window as any).uixCoordinator?.disableEntityPictureImageOverride) return;
    this.uix_image_retries = 0;
    clearTimeout(this._bindUixDebounce);
    this._bindUixDebounce = setTimeout(() => bindUix(this), UIX_PATCH_DEBOUNCE_MS);
  }
}

function joinSet(dst: Set<any>, src: Set<any>) {
  for (const s of src) dst.add(s);
}

// Shadow-root crossings count as steps, so 20 is needed to reliably traverse
// deeply nested shadow trees (e.g. map markers inside dialogs inside cards).
const MAX_PARENT_STEPS = 20;

async function findParentUix(node: any, step = 0): Promise<Set<Uix>> {
  let uixElements: Set<Uix> = new Set();
  if (step === MAX_PARENT_STEPS) return uixElements;
  if (!node) return uixElements;

  if (node.updateComplete) await node.updateComplete;

  if (node._uix) {
    for (const uix of node._uix) {
      if (uix.styles) uixElements.add(uix);
    }
  }

  if (node.parentElement)
    joinSet(uixElements, await findParentUix(node.parentElement, step + 1));
  else if (node.parentNode)
    joinSet(uixElements, await findParentUix(node.parentNode, step + 1));
  if ((node as any).host)
    joinSet(uixElements, await findParentUix((node as any).host, step + 1));
  return uixElements;
}

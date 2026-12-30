import { ContextEvent, createContext } from "@lit/context";
import { updateHaTileIcon, type UixTileIconConfig } from "../helpers/dom/ha-tile-icon";

// Home Assistant exposes this context key for custom frontend elements.
const STATES_CONTEXT = createContext<Record<string, any>>("states");

/** Subscribe from the inserted icon so requests follow its actual context tree. */
export function subscribeTileIconStates(
  icon: HTMLElement,
  onStates: (states: Record<string, any>) => void,
): () => void {
  let active = true;
  let unsubscribe: (() => void) | undefined;
  const onContext = (states: Record<string, any>, nextUnsubscribe?: () => void) => {
    if (!active) {
      nextUnsubscribe?.();
      return;
    }
    if (unsubscribe && unsubscribe !== nextUnsubscribe) unsubscribe();
    unsubscribe = nextUnsubscribe;
    if (states && typeof states === "object") onStates(states);
  };
  icon.dispatchEvent(new ContextEvent(STATES_CONTEXT, icon, onContext, true));
  return () => {
    active = false;
    unsubscribe?.();
    unsubscribe = undefined;
  };
}

/** Refresh only when this icon's entity changes, including its removal. */
export function refreshBrokerTileIconState(
  icon: HTMLElement,
  config: UixTileIconConfig | undefined,
  states: Record<string, any> | undefined,
): void {
  if (!config?.entity || !states) return;
  const stateIcon = icon.querySelector(':scope > ha-state-icon[slot="icon"]') as (HTMLElement & { stateObj?: any }) | null;
  // The root hass and states context can both report the same update.
  if (stateIcon && stateIcon.stateObj === states[config.entity]) return;
  updateHaTileIcon(icon, config, { states });
}

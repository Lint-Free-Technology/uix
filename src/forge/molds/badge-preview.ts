import { HuiBadge } from "../uix-forge-types";
import { UixForge } from "../uix-forge";

/** Read the containing badge's preview state across Home Assistant's overlay. */
export function badgePreview(forge: UixForge): boolean {
  const parent = forge.parentElement;
  const badge = parent?.localName === "ha-skeleton-overlay"
    ? parent.parentElement
    : parent;
  return (badge as HuiBadge | null)?.preview || false;
}

---
description: Inspect and edit entity states with UIX Tools.
---
# UIX Tools

UIX Tools is available to administrators from the Home Assistant sidebar. It requires Home Assistant 2027.1.0 or newer.

## States

The States tab preserves the layout and workflow of Home Assistant Frontend 20261125.7. It lists current entity states and attributes, with optional device and area columns. Use the filters to search by entity, state, device, area, or attribute; `*` matches any number of characters. For attributes, use `key: value` to match both parts.

Select an entity ID to populate the state editor. The editor can set the state and YAML attributes, refresh the selected entity, and link to its history. Setting a state changes Home Assistant's representation; it does not communicate with a physical device. Use the row icons to copy an entity ID or open more information.

The table uses a UIX-specific `uix-tools-virtualizer` element for large lists. This has the same role as the original `lit-virtualizer` element but a different tag name, so DOM selectors targeting the original tag need updating.

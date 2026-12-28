---
title: UIX Forge
description: Learn about UIX Forge, a powerful custom element that combines templates, sparks, and UIX styling.
---
UIX Forge lets you use templates anywhere in a Home Assistant element's
configuration, then add behaviours with [UIX Forge Sparks](./sparks/) and
style the result with UIX. It can also keep templates that belong to the
wrapped card or badge—such as Markdown content or native visibility—so Home
Assistant evaluates them normally.

In YAML, put the wrapped element's own configuration in
[`element_base`](./forge.md#keep-the-elements-configuration-in-element_base)
when it needs to be passed through unchanged, and put the values Forge should
change in `element`.

Forge supports cards, badges, rows, picture elements, sections, footers, card features, and [Dashboard, View, and Section strategies](forge.md#strategies). The `element_base`/`element` layout works with every mold. You can also use a card as a row inside an Entities card with a [cross-context mold](forge.md#cross-context-molds).

See [Forge](./forge.md) for complete forge config reference.

## Foundries

A **foundry** is a reusable UIX Forge configuration: save `forge`, `element`, and `element_base` blocks once, then reuse them across many cards. A Foundry `element_base` is editor-preserved source. Save it from the Forge editor's Export YAML and retain it when editing the Foundry, so that Native configuration remains available for future visual-editor support. `element_disabled_paths` remains local to each Forge that uses the Foundry.

See [Foundries](./foundries.md) for a full guide including merge behaviour, nested foundries, and management via the integration options.

## Sparks

Sparks are optional behaviours that you add to the `forge.sparks` list. Each spark has a `type` key and its own options.

Available sparks:

- :material-format-list-bulleted: [Entities](sparks/entities.md) — use auto-entities filters to fill a list or collect entity IDs for a patch or template.
- :material-file-tree: [Configuration](sparks/config.md) — add, change, or remove parts of a config, including the output of a Home Assistant strategy.
- :material-home-analytics: [Home Summary](sparks/home-summary.md) — choose which entities count toward a native Home Overview summary.
- :speech_balloon: [Tooltip](./sparks/tooltip.md) — attach a styled tooltip to any element inside the forged element.
- :material-button-cursor: [Button](./sparks/button.md) - attach a styled button (`ha-button`) with actions as a sibling before or after any element within the forged element.
- :material-badge-account-horizontal-outline: [Badge](./sparks/badge.md) - insert a Web Awesome-styled `uix-badge` as a sibling before or after any element within the forged element.
- :label: [Attribute](./sparks/attribute.md) — add, replace or remove an attribute of any element within the forged element.
- :zap: [Event](./sparks/event.md) — receive DOM events from `fire-dom-event` actions and expose their data as template variables.
- :star: [Tile Icon](./sparks/tile-icon.md) — insert a `ha-tile-icon` element as a sibling before or after any element within the forged element.
- :material-alert-circle-outline: [Alert](./sparks/alert.md) — simulate an alert card or badge for any entity with configurable states, colors, and pulse.
- :shield: [State badge](./sparks/state-badge.md) - insert a `state-badge` element as a sibling before or after any element within the forged element.
- :material-grid: [Grid](./sparks/grid.md) - apply **CSS Grid** layout to any container element inside a forged element
- :mag: [Search](./sparks/search.md) - queries a container within a forged element with a CSS selector and optional inner text to find, then apply mutations to the found element(s).
- :material-map: [Map](./sparks/map.md) — preserve the map view and add tours, history sliders, and entity filters with configurable control positions.
- :material-lock: [Lock](./sparks/lock.md) — overlay a lock icon on any element until the user passes a frontend or secure lock challenge.
- :material-form-select: [Form](./sparks/form.md) — add a Home Assistant form and optional submit and clear actions to a forged element.
- :material-star-four-points-outline: [Overlay Icon](./sparks/overlay-icon.md) — overlay a `ha-icon`/`ha-state-icon` on any element inside the forged element.
- :material-image-outline: [Background](./sparks/background.md) — inject a background layer (colour, image, video, or live camera) behind any element within the forged element.
- :material-palette: [Theme](./sparks/theme.md) — apply a Frontend theme to the forged element or one of its descendants.

Forge locks support frontend `locks` and private named `secure_locks`; see the [lock spark](./sparks/lock.md).

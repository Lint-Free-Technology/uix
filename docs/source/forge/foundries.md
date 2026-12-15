---
title: Foundries
description: Foundries are reusable UIX Forge configurations that let you define Forge, Element, and Native-base fragments once and apply them to many elements.
---
# Foundries

A **foundry** is a named UIX Forge configuration stored in Home Assistant. It acts as a reusable base configuration: define `forge`, `element`, and (when exported by the Forge editor) native `element_base` fragments once, give it a name, and reference it in any number of elements with a single `foundry:` key. Local fragments are merged on top, so you can still override values per element.

## Global foundries

There are two special reserved foundry names which, if defined, are automatically merged into *every* forge configuration across your dashboard, whether they explicitly request a foundry or not.

- `global` — if a foundry with this exact name exists, it is merged as the absolute base configuration for all forges.
- `global_<mold-type>` — if a foundry with this exact name exists (e.g. `global_card`, `global_badge`, `global_row`), it is merged immediately after `global` for all forges of that mold. The mold is determined either from the local config or from an explicitly referenced foundry.

These are useful for defining a consistent base set of macros, sparks, or default styles without needing to add `foundry: my_base_foundry` to every element.

See [Example Global foundry using macro](#example-global-foundry-using-macro) for an example of a global foundry in use.

## Managing foundries

Foundries can be managed in two ways: as **UI Foundries** configured directly in the Home Assistant UI (suitable for small numbers of foundries), or as **YAML File Foundries** stored on disk (better for larger sets, bulk authoring, and version control).

### UI Foundries

UI Foundries are configured directly through the Home Assistant integration UI and managed by the integration.

1. Go to **Settings → Devices & Services → UI eXtension → Configure (cog)**.
2. Choose **Manage UI foundries**, then one of the options:
   - **Add a foundry** — enter a name and a YAML config object.
   - **Edit a foundry** — select a saved foundry from the dropdown, then update its config.
   - **Delete a foundry** — select a saved foundry from the dropdown and confirm.

The foundry name must be unique. It is used as the `foundry:` key in your element config.

### YAML File Foundries

You can store foundries in ordinary YAML files anywhere inside (or accessible from) your HA config directory and register those files with UIX. This approach:

- supports version control (git, etc.)
- lets you use any text editor
- supports YAML anchors (`&`) and merge keys (`<<: *`) for DRY configurations
- supports `!include` directives within the registered file's directory and its subdirectories

#### File format

Each file must have a top-level `uix_foundries` key whose value is a mapping of foundry names to foundry configs:

```yaml
uix_foundries:
  light_tile:
    forge:
      mold: card
    element:
      type: tile
      entity: light.bed_light

  switch_tile:
    forge:
      mold: card
    element:
      type: tile
      entity: switch.living_room
```

#### YAML anchors

YAML anchors and merge keys work well for sharing repeated values at the same level of a config. A common use-case is reusing formatting options across multiple entities in a `custom:multiple-entity-row` card:

```yaml
uix_foundries:
  browser_multiple_entity_anchors:
    forge:
      mold: row
      billets:
        id: my_browser_id
    element:
      type: custom:multiple-entity-row
      entity: binary_sensor.{{ id }}
      entities:
        - entity: sensor.{{ id }}_browser_battery
          <<: &width                    # define anchor inline on first use
            format: precision2
            styles:
              text-align: center
        - entity: sensor.{{ id }}_browser_height
          <<: *width                    # reuse the same formatting options
```

!!! warning "YAML merge keys are shallow"
    YAML merge keys (`<<: *anchor`) perform a **shallow** merge — they only copy top-level keys. This means they are not suitable for sharing a common `forge` + `element` base across multiple foundries, because merging at the foundry root level would replace the entire `element` object rather than merging its contents. Use [nested foundries](foundries.md#nested-foundries) instead, which performs a deep recursive merge.

#### Registering a file

1. Go to **Settings → Devices & Services → UI eXtension → Configure (cog)**.
2. Choose **Manage foundry files**, then **Register a foundry file**.
3. Enter the path to the file — either absolute or relative to the HA config directory (e.g. `uix/my_foundries.yaml`).

UIX validates the file before saving the registration. If the file cannot be found, fails to parse, or is missing the required `uix_foundries` key, an error is shown.

#### Reloading files

File contents are read when foundries are first requested by the browser and whenever foundries are updated. To force all connected browser sessions to reload the latest file contents without restarting Home Assistant:

1. Go to **Settings → Devices & Services → UI eXtension → Configure (cog)**.
2. Choose **Manage foundry files**, then **Reload foundry files**.

If your dashboard is in **YAML mode**, you can also use the dashboard's built-in **Refresh** button — UIX listens for the `config-refresh` event that the refresh button dispatches and automatically re-reads all registered foundry files.

Home Assistant Tools YAML tab also has a `UIX Foundries` reload button which will show any errors in file foundries.

#### Removing a file registration

1. Go to **Settings → Devices & Services → UI eXtension → Configure (cog)**.
2. Choose **Manage foundry files**, then **Deregister a foundry file** and select the file from the dropdown.

This removes the registration only — the file itself is not deleted.

#### Precedence

When a foundry name appears in both a YAML file and a UI foundry, the **UI foundry takes precedence**. When the same name appears in multiple files, the **last registered file wins**. This includes the special Global foundry names of `global` and `global_<mold-type>`.

## Using a foundry

Reference a foundry by name using the `foundry:` key:

```yaml
type: custom:uix-forge
foundry: my_tile
```

The foundry's `forge`, `element`, and optional `element_base` configs are applied as if they were written directly on the UIX Forge config. Foundry `element_base` holds the card or badge settings that pass through unchanged, while local `element_base` can extend or replace it.

You can add or override any key locally — local values take precedence over the foundry:

```yaml
type: custom:uix-forge
foundry: my_tile
element:
  entity: light.kitchen
```

## Foundry config structure

A foundry is a YAML object that can contain `foundry`, `forge`, `element`, and an optional `element_base` key:

```yaml
forge:
  mold: card
  uix:
    style:
      hui-tile-card $: |
        ha-card {
          --tile-color: red !important;
        }
element:
  type: tile
  entity: "{{ 'sun.sun' }}"
```

Foundry `element` contains the values Forge applies. An optional Foundry `element_base` contains card or badge settings that pass through unchanged: it is merged through Foundry inheritance before any local `element_base`, and its templates are evaluated by Home Assistant or the wrapped element rather than Forge. It is editor-preserved source: create or update it from YAML generated by the Forge editor's **Export** tab, and retain it if you want that Native configuration available for future visual-editor support. `element_disabled_paths` remains local to the consuming Forge: a Foundry, including `global` and `global_<mold>`, cannot set it.

### Using a Foundry type with the Native editor

A Foundry may put a concrete element `type` in its `element` mapping. It remains a normal complete Forge element until a consuming Forge adds `element_base`. To use it with the Native editor, repeat the same literal type in the local `element_base`; this declares the Native element while retaining the other Foundry `element` fields as values Forge applies.

```yaml
# Foundry: room_tile
forge:
  mold: card
element:
  type: tile
  name: "{{ config.entity }}"

# Dashboard card
type: custom:uix-forge
foundry: room_tile
element_base:
  type: tile
  entity: light.kitchen
```

The two `type` values must be the same concrete string. A dynamic type, a mismatch, or a local `element.type` is invalid when `element_base` is present. The Foundry's inherited type is used only as the matching Native anchor and is removed from the overlay before composition.

See [Keep the element's configuration in `element_base`](./forge.md#keep-the-elements-configuration-in-element_base) for the complete model, and [UIX Forge](./index.md) for the other `forge` and `element` options.

## YAML security

Foundry and Broker configurations are sent to connected Home Assistant users. Do not put passwords, PINs, tokens, or other secrets in these configurations, including values supplied by templates or included files. UIX cannot keep a value secret after it is sent to a browser; frontend locks do not protect it.

Registered YAML files support `!include` and the `!include_dir_*` variants for files within the registered file's directory and its subdirectories. Include paths are relative to the file containing the directive. Paths outside that directory, hidden paths, and `secrets.yaml` are blocked. YAML anchors and merge keys remain available.

### Parameters in a separate file

Use `!uix_param [file, key]` in a registered Foundry or Broker YAML file to select one top-level key from a separate YAML mapping. The file path is relative to the YAML file containing the tag and follows the same directory and private-file restrictions as `!include`. Both the filename and key must be non-empty strings. A missing file, non-mapping file, missing key, invalid tag, or recursive include makes the registered file invalid.

For example, a Broker file can refer to a user match stored in a subdirectory.

```yaml
uix_broker:
  - realm: browser
    anchor: "&home-assistant"
    rules:
      - type: user
        match: !uix_param [parameters/users.yaml, wall_panel]
    directives: []
```

```yaml
# parameters/users.yaml
wall_panel: "Wall Panel"
administrator: "Darryn"
```

The selected value can be a scalar, list, or mapping. This feature separates configuration for reuse or sharing. **It does not prevent disclosure.** Selected values are included in the Foundry or Broker configuration sent to connected browsers. Do not store private values for use with `!uix_param`. `!secret` and `!env_var` remain blocked in parameter files as well as their includes. UI-managed configuration does not resolve `!uix_param`; use it in registered YAML files.

UIX blocks `!secret` and `!env_var` in registered Foundry and Broker YAML, including included files, and replaces their values with null. UI-managed Foundry and Broker settings also replace quoted YAML tag expressions such as `"!secret my_pin"` and `"!include file.yaml"` with null. These references are not resolved. UIX creates a single repair and logs a warning when it encounters a blocked secret. The repair clears after a configuration update or reload once all registered Foundry and Broker files and UI-managed settings can be checked and no blocked secrets remain. Home Assistant dashboard YAML is unaffected.

This is a breaking change for Foundry and Broker configurations that previously used `!secret`. Move private lock codes into [secure locks](../forge/sparks/lock.md#define-secure-locks), where `!secret` remains supported. A frontend lock can use a literal code when you accept that the code is visible to users who receive its configuration. Remove other secrets from Foundry and Broker configuration or redesign the affected feature so private values stay on the backend. A frontend lock whose `code` or `pin` is blocked remains locked and shows an error. Review whether previously used secrets were exposed and consider changing sensitive credentials.

## Merge behaviour

When a forge configuration is resolved, it merges settings from several sources. Keys are merged in this order — later entries win:

1. **Global** — the `global` foundry config (if it exists).
2. **Global Mold** — the `global_<mold-type>` foundry config (if it exists for the resolved mold type).
3. **Foundry Base(s)** — if the named foundry itself has a `foundry:` key, its bases are resolved recursively.
4. **Foundry** — the explicitly named foundry config.
5. **Local** — keys defined directly on the forge config.

For **object values** (e.g. `forge`, `element`, and `element_base`), merging is recursive: nested keys are merged individually rather than the whole object being replaced. A Foundry `element_base` merges before any local `element_base`; Forge then combines those card/base settings with the `element` values, subject to the matching-type rule above. For **array and scalar values**, the local value replaces the foundry value entirely, with one exception for `forge.sparks`:

- Local spark entries are **appended** by default.
- To override/merge a spark, give both entries the same `id` (or `spark_id`).
- Spark override matching requires both the same identifier and the same spark `type`.
- Set `forge.sparks: []` locally to explicitly clear inherited sparks.

For example, save a named Entities Spark filter once and reuse it in a Home Summary card, a strategy patch, or an Entities card. Each Forge can use the shared filter to collect IDs or fill its own list. See [Reuse an Entities Foundry query in another element](sparks/entities.md#reuse-an-entities-foundry-query-in-another-element).

### Merge example

Foundry `weather_tile`:

```yaml
forge:
  mold: card
  macros:
    entity_color: "my_macros.jinja"
element:
  type: weather-forecast
  show_current: true
  show_forecast: false
```

Element config:

```yaml
type: custom:uix-forge
foundry: weather_tile
element:
  entity: weather.home
  show_forecast: true
```

Resolved config:

```yaml
forge:
  mold: card
  macros:
    entity_color: "my_macros.jinja"
element:
  type: weather-forecast
  entity: weather.home        # from element
  show_current: true          # from foundry
  show_forecast: true         # overridden by element
```

## Nested foundries

A foundry can itself reference another foundry using the `foundry` key. This lets you build a hierarchy of shared configs.

Foundry `base_tile`:

```yaml
forge:
  mold: card
  uix:
    style:
      hui-tile-card $: |
        ha-card {
          border-radius: 20px;
        }
element:
  type: tile
```

Foundry `light_tile` (extends `base_tile`):

```yaml
foundry: base_tile
element:
  vertical: false
  features_position: inline
  features:
    - type: light-brightness
```

Forge:

```yaml
type: custom:uix-forge
foundry: light_tile
element:
  entity: light.living_room
```

The resolved config merges all three layers: `base_tile` → `light_tile` → forge config.

!!! warning "Circular references"
    If a chain of foundry references loops back to a foundry already in the chain, UIX detects the cycle and throws an error. Always ensure your foundry hierarchy is acyclic.

## Billets in foundries

[Billets](../forge/forge.md#billets) are a good fit for foundries because they act as named slots that individual forge instances can fill or override without touching the foundry templates.

There are two complementary patterns:

### Pattern 1 — define defaults in the foundry, override per instance

Define the billet with a sensible default in the foundry. Each instance can leave it as-is or override it with a local value. Templates in the foundry use the billet directly without needing any fallback logic.

Foundry `accent_tile`:

```yaml
forge:
  mold: card
  billets:
    accent: teal
element:
  type: tile
  entity: "{{ config.entity }}"
  uix:
    style: |
      ha-card {
        --tile-color: {{ accent }} !important;
      }
```

Instance — accepts the foundry default:

```yaml
type: custom:uix-forge
foundry: accent_tile
entity: light.bed_light
```

![Foundry billets example](../assets/page-assets/forge/foundries-billets.png)

Instance — overrides the accent color:

```yaml
type: custom:uix-forge
foundry: accent_tile
entity: light.bed_light
forge:
  billets:
    accent: blue
```

![Foundry billets override example](../assets/page-assets/forge/foundries-billets-override.png)

### Pattern 2 — define empty billet slots in the foundry

When the foundry should not impose any value and the billet is expected to be supplied by the instance, define the billet as `~` (null). The foundry templates must then handle the `none` case gracefully, either by providing a fallback using `or` or `default()`, or by guarding with `{% if %}`.

Foundry `flexible_tile`:

```yaml
forge:
  mold: card
  billets:
    accent: ~          # empty slot — instance is expected to override this
    label: ~           # optional label, templates handle none gracefully
element:
  type: tile
  entity: "{{ config.entity }}"
  name: "{{ label or state_attr(config.entity, 'friendly_name') }}"
  uix:
    style: |
      ha-card {
        {%- if accent %}
        --tile-color: {{ accent }} !important;
        {%- endif %}
      }
```

Instance — supplies the accent, leaves label empty:

```yaml
type: custom:uix-forge
foundry: flexible_tile
entity: light.bed_light
forge:
  billets:
    accent: teal
```

![Foundry billets empty example](../assets/page-assets/forge/foundries-billets-empty.png)

Instance — supplies both billets:

```yaml
type: custom:uix-forge
foundry: flexible_tile
entity: light.bed_light
forge:
  billets:
    accent: pink
    label: Bed sconce
```

![Foundry billets empty example](../assets/page-assets/forge/foundries-billets-empty2.png)

!!! note "UI Foundries: comments are stripped"
    Home Assistant stores UI foundry configs as JSON, so YAML comments are not preserved. Use descriptive billet names (e.g. `accent_color`, `card_label`) to make the purpose of each slot self-evident to anyone editing instances. YAML File Foundries stored on disk are not affected — comments in those files are preserved as usual.

## UIX styling from a foundry

A foundry can include a `uix` key under `forge` that applies [UIX styling](../using/index.md) to the forged element wrapper. Foundry styles are merged with any `uix` key in the local `forge` config, with the local forge config taking precedence.

!!! tip "Combining styles"
    If you need to have root styling and shadow root styling, use YAML selectors placing your root styling in the root key `.:`. If you use text only for `style:` on element you will override all yaml styles in foundries.

```yaml
# Foundry: "styled_tile"
forge:
  mold: card
  uix:
    style:
      hui-tile-card $: |
        ha-card {
          --tile-color: red !important;
        }
element:
  type: tile
```

```yaml
# Forge — adds its own uix style on top
type: custom:uix-forge
foundry: styled_tile
forge:
  uix:
    style:
      .: |
        :host {
          --ha-card-border-radius: 20px;
        }
element:
  entity: light.bed_light
```

![Foundry UIX styling](../assets/page-assets/forge/foundries-uix-styling.png)

## Example Global foundry using macro

!!! tip
    If you need to use a macro as a boolean it needs to use the `returns` format. Otherwise the macro will return a string and you will get unexpected results.

Foundry named `global`

```yaml
forge:
  macros:
    is_festive_day:
      returns: true
      template: "{% do returns(is_state('input_boolean.festive_day','on')) %}"
```

UIX Forge picture card:

```yaml
type: custom:uix-forge
forge:
  mold: card
  grid_options:
    columns: full
    rows: 4
element:
  type: picture
  image:
    media_content_id: |
      media-source://media_source/local/{{ 'birthday.jpg' if is_festive_day() else 'kitchen.jpg' }}
```

![Example global foundry using macro](../assets/page-assets/forge/foundries-global-macro.gif)

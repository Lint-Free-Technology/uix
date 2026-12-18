---
description: Learn how UIX contexts apply structured, scoped behavior to Home Assistant UI areas.
---
# UIX contexts

UIX contexts apply structured behaviour to a UIX host and everything below it. They are a way to make a UI area aware of where it appears without adding selection rules to every consumer.

## Defining a context

Theme context bindings use `uix-<thing>-context-yaml` on any UIX target. The value is a YAML list of bindings. The `anchor` uses the same [host/element path selection](dom.md#hostelement-path-selection) syntax as UIX styling. A host-only anchor matches the UIX host or an ancestor and applies to the UIX host. A path following the host filter selects descendant scope hosts, with a final `$` selecting the shadow root's host. The first matching binding for each scope host is used. Entity-name context is delivered through a scoped `hass` property or Home Assistant formatter context, depending on the selected host.

An element that already accepts a `uix:` configuration can define a context directly with `uix.context`. Direct configuration takes precedence over a matching theme binding on the same host.

Contexts apply below their host, so a view context reaches its cards and rows. A card or row can provide a more specific direct context for its own subtree.

## Relative-time context

!!! info
    Relative-time context available in 10.1.0-beta.0

`relative_time` rules change the style requested for Home Assistant relative timestamps. For example, this view context changes the default long style to short for timestamp displays in its cards, rows, and badges:

```yaml
my-uix-theme:
  uix-theme: my-uix-theme
  uix-view-context-yaml: |
    - anchor: "&hui-view"
      relative_time:
        rules:
          - when:
              request: default
            use: short
```

`when.request` accepts `default`, `long`, or `short`; `use` accepts `long` or `short`. `default` matches a relative timestamp with no explicit style. As with entity-name rules, `when` can be a list, the first matching rule wins, and a more specific context is tried before an inherited context. A direct `relative_time` definition replaces the theme definition on the same host. A card's explicitly configured style is preserved unless a rule matches that style.

The rules apply to Home Assistant's timestamp display, including relative `last_changed` and `last_updated` values. Other timestamp formats and date-only relative displays are unchanged. This context is configured through UIX, not the Home Assistant browser profile.

## Entity-name context

`entity_name` controls which parts make up an automatic entity name. It does not alter a custom display name set by the user.

### Energy dashboard example

```yaml
my-uix-theme:
  uix-theme: my-uix-theme
  uix-root-context-yaml: |
    - anchor: "&ha-panel-energy"
      entity_name:
        rules:
          - when:
              request: [parent_device, device]
            use: [entity]
```

The example changes Energy dashboard labels from the parent-device and device parts to the entity part only.

### More-info group example

To remove device names from group members in a more-info dialog, filter the dialog by its registry entry and select the info content.

```yaml
my-uix-theme:
  uix-theme: my-uix-theme
  uix-more-info-context-yaml: |
    - anchor: "&{.parentNode.host._entry.platform='group'} ha-more-info-info $"
      entity_name:
        rules:
          - when:
              - request: default
              - request: [device, entity]
              - request: [device]
            use: [entity]
```

The anchor limits the rule to entities whose registry platform is `group`, using the dialog's registry entry. The path then selects the info element as the scope host. Home Assistant can request only the device name when group members share an entity name, so the example also replaces `[device]` with `[entity]`. This affects matching name requests throughout the info content. The dialog title is outside this context. Custom display names are preserved.

### View example

A view can remove repeated device names from cards below it by using the existing `view` target. This transforms a request for the device and entity parts into an entity-only name.

```yaml
my-uix-theme:
  uix-theme: my-uix-theme
  uix-view-context-yaml: |
    - anchor: "&hui-view"
      entity_name:
        rules:
          - when:
              request: [device, entity]
            use: [entity]
```

Card-level `uix.context` can still provide a more specific exception where a particular entity needs its device name. See [Tile cards](#tile-cards) for how these rules apply to explicitly selected tile name parts.

### Card example

A card can remove repeated device names from rows below it by using the existing `card` target. This transforms a request for the device and entity parts into an entity-only name. Here only entities cards with UIX class tag `type-entities` will match.

```yaml
  uix-card-context-yaml: |
    - anchor: "&.type-entities"
      entity_name:
        rules:
          - when:
              - request: default
              - request: [device, entity]
            use: [entity]
```

### Direct card example

You can add a direct context to a card.

```yaml
uix:
  context:
    entity_name:
      rules:
        - when:
            - request: default
            - request:
                - device
                - entity
          use:
            - entity
```

### Tile cards

From Home Assistant 2027.1, tile cards use entity content for their primary and secondary lines. When a tile uses its default name, a rule with `request: default` applies to the visible name. A literal custom name remains unchanged.

When a tile line explicitly selects name parts, Home Assistant formats each part separately. A rule such as `request: [device]` or `request: [entity]` can therefore match that individual part, but `request: [device, entity]` does not match the two visible parts together. This also applies to an existing tile with a multi-part `name` configuration: Home Assistant converts it to content parts when the card loads.

For example, a tile line containing device and entity parts can match the following rule for its device part:

```yaml
entity_name:
  rules:
    - when:
        request: [device]
      use: [entity]
```

This changes only the device-part request; the entity part is still formatted separately. Home Assistant may suppress identical device and entity results, while replacements containing additional name parts or text can produce repeated words. UIX applies the first matching rule once per request; it does not apply another rule to the replacement.

### Rules

`when.request` is either `default` or an exact list of requested entity-name parts. `when` can also be a list when several requests use the same result. `use` accepts the same shorthand list. The allowed shorthand values are `floor`, `area`, `parent_device`, `device`, and `entity`.

```yaml
entity_name:
  rules:
    - when:
        - request: default
        - request: [device, entity]
      use: [entity]
```

The example uses the entity name for both a default request and a request for the device and entity parts.

```yaml
entity_name:
  rules:
    - when:
        request: [parent_device, device]
      use:
        - type: device
        - type: text
          text: "-"
        - type: entity
```

Home Assistant normally separates name parts with a space, so the example renders `Device - Entity`. For complete punctuation control, use the object form and set the separator explicitly.

```yaml
entity_name:
  rules:
    - when:
        request: [parent_device, device]
      use:
        items:
          - type: device
          - type: text
            text: " — "
          - type: entity
        options:
          separator: ""
```

### Direct configuration

An element that already accepts a `uix:` configuration can provide an entity-name context directly.

```yaml
uix:
  context:
    entity_name:
      rules:
        - when:
            request: default
          use: [entity]
```

## Debugging

Select an affected element in your browser's inspector and run `uix_context($0)` in the console. It shows the contexts inherited by that element and includes a `format()` helper to check a specific name request.

```js
uix_context($0).format("sensor.sun_next_dusk", [
  { type: "device" },
  { type: "entity" },
]);
```

Set `debug: true` in a context while configuring it to log the applied context and the first match for each entity-name rule.

```yaml
uix:
  context:
    debug: true
    entity_name:
      rules:
        - when:
            request: default
          use: [entity]
```

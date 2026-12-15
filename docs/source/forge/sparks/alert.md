---
description: Simulate Home Assistant alert cards and badges for any entity with the Alert spark.
icon: material/alert-circle-outline
---

# :material-alert-circle-outline: Alert spark

!!! info
    Alert spark available in 10.1.0-beta.0

The `alert` spark creates an alert card or badge using Home Assistant's tile or badge components. Use it with a Forge blank card or blank badge. It supports entities from any domain, configurable alert states, names, icons, colors, actions, and an optional pulse. An alert can also use an `active` condition without an entity.

```yaml
type: custom:uix-forge
forge:
  mold: card
  sparks:
    - type: alert
      entity: update.router
      alert_state: "on"
      alert_color: orange
      clear_color: green
      pulse: true
      name: Router update
```

For a badge, use `type: custom:uix-forge` in the dashboard's `badges` list, add `mold: badge` under `forge`, and use the same `forge.sparks` configuration with no `element`. The spark replaces the blank element's presentation, so use one Alert spark per blank card or badge.

Other Sparks can still use the blank element's default target. Their content appears in the blank wrapper alongside the alert, as a separate card or badge container.

## Configuration

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | string | — | `alert`. |
| `entity` | string | — | Entity ID to display; required unless `active` is set. |
| `alert_state` | string, number or boolean | domain default | A state that activates the alert. Quote YAML values such as `"on"` and `"off"`. |
| `alert_states` | list | domain default | States that activate the alert. Takes precedence over `alert_state`. |
| `active` | boolean | — | Override the state comparison, for example with a Forge template. Without an entity, this determines the alert state. |
| `alert_color` | string | `state` | Color when active: `state`, `none`, a Home Assistant color token, or a CSS color. |
| `clear_color` | string | `none` | Color when inactive, with the same options as `alert_color`. |
| `pulse` | boolean | `false` | Animate the background while active; reduced-motion preferences disable the animation. |
| `name`, `icon` | string | entity defaults | Set the default name or icon for both states. Without an entity, the defaults are `Alert` and `mdi:alert-circle-outline`. |
| `clear_name`, `clear_icon` | string | `name`, `icon` | Set the clear-state name or icon; these also serve as the default for the active state. If both aliases are supplied, `clear_name` or `clear_icon` takes precedence. |
| `alert_name`, `alert_icon` | string | alert-state name or icon | Override the name or icon when active. |
| `hide_state` | boolean | `false` | Hide the state and time on a card. |
| `vertical` | boolean | `false` | Use the vertical tile layout on a card. |
| `show_name`, `show_state`, `show_icon` | boolean | `true` | Control the corresponding parts of a badge. |
| `tap_action`, `hold_action`, `double_tap_action` | action | more-info on tap with an entity; otherwise none | Home Assistant actions for the alert. |

The default alert states match the native alert card: `triggered` for alarm control panels, `open` for covers, `jammed`, `unlocked`, or `open` for locks, and `on` for other domains. A configured but missing entity displays an error. State colors depend on Home Assistant's entity color rules; set `alert_color` explicitly if the entity has no state color. Without an entity, `state` uses the theme error color and no state or relative time is displayed.

Forge templates can express conditions beyond a list of states. When using an `active` template, also set the spark's `entity` to display its standard entity state and last-changed time and enable the default more-info tap action. Define the entity at the Forge level and reuse `config.entity` throughout the configuration:

```yaml
type: custom:uix-forge
entity: input_number.test_number
forge:
  mold: card
  sparks:
    - type: alert
      entity: |
        {{ config.entity }}
      active: |
        {{ states(config.entity) | int(0) == 1 }}
      alert_color: red
      clear_color: green
      pulse: true
      name: Temperature normal
      alert_name: Temperature alert
      icon: mdi:thermometer
      alert_icon: mdi:thermometer-alert
```

An entity is optional when `active` is supplied. This badge derives its condition from a template but does not display a particular entity:

```yaml
type: custom:uix-forge
forge:
  mold: badge
  sparks:
    - type: alert
      active: "{{ states('sensor.server_temperature') | float(0) > 60 }}"
      alert_color: red
      clear_color: green
      clear_name: Server normal
      alert_name: Server hot
      clear_icon: mdi:thermometer
      alert_icon: mdi:thermometer-alert
```

See [Forge templates](../forge.md) for configuration and template behavior.

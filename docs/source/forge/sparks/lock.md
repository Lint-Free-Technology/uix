---
title: Lock spark
description: Apply a frontend or secure lock challenge to a Forge element.
---
# :material-lock: Lock spark

The `lock` spark overlays an element until the current user passes a PIN, passphrase, or confirmation challenge. The same secure lock definitions are used by the [Broker lock directive](../../broker/directives.md#lock) and [`locked_action`](../../extras/uix-actions.md#locked_action-require-a-code-or-confirmation-before-an-action).

!!! warning "Interface lock"
    A lock is an interface guard, not authorization for a Home Assistant action. A user who can perform an action through another interface or API can bypass the overlay. Home Assistant permissions govern the underlying action.

<a id="define-backend-locks"></a>

## Define secure locks

Configure secure locks in the Home Assistant UI, in registered YAML files, or both. Secure lock definitions, including user names and codes, are kept on the backend and are not sent to clients. Frontend lock definitions are sent to the browser. Confirmation titles and text are sent to the current browser, so they must not contain secrets; UIX rejects `!secret` there.

### UI secure locks

Go to **Settings → Devices & Services → UI eXtension → Configure → Manage UI secure locks** to add, edit, or delete named secure locks. Enter each lock ID and its configuration as an object. To use a Home Assistant secret in a UI secure lock, quote the reference in the YAML editor, for example `code: "!secret household_lock_code"`.

### Secure lock files

Create a YAML file with a top-level `uix_locks` mapping, then use **Manage secure lock files → Register a secure lock file** to register its path. Paths may be absolute or relative to the Home Assistant configuration directory. Do not place a secure lock file in `www` or register a Foundry or Broker file as a secure lock file. `!secret` is supported for private values; other YAML tags, including `!include`, are not supported in secure lock files. UIX does not assume or create a default secure lock file.

Registered files are read in order, with later files overriding earlier files for the same ID. UI secure locks take precedence over secure locks in files with the same ID. UIX checks registered files for changes when resolving a lock; after editing a file, use **Manage secure lock files → Reload secure lock files** or **Developer Tools → YAML → UIX Locks** to refresh existing overlays without restarting Home Assistant. The Developer Tools button also reports invalid or missing registered files.

```yaml
uix_locks:
  household:
    code: !secret household_lock_code
    admins: true
    retry_delay: 2s
    max_retries: 3
    max_retries_delay: 30s
  guest:
    users: [Guest]
    code: !secret guest_lock_code
  conditional:
    code: !secret household_lock_code
    admins: true
    active: "{{ is_state('input_boolean.test_boolean', 'on') }}"
```

Quote numeric codes in `secrets.yaml` to retain leading zeroes. UIX tells the browser whether the selected code contains only digits so Home Assistant can show the appropriate input. User names refer to Home Assistant display names. Each name in the referenced locks must resolve to exactly one Home Assistant user, including inactive and system users. A missing or ambiguous name blocks the lock for everyone, including administrators, even when `@allow` is configured. Update named entries if a user is renamed, and resolve duplicate display names in Home Assistant.

A secure lock can set `users` to a list of names, `except` to names excluded from a general lock, and `admins: true` to include administrators. A general lock excludes administrators by default. `active: false` marks a matching inactive lock. A secure lock's `active` can also be a Home Assistant template returning a boolean, as in the `conditional` example above. It runs on the backend and does not have access to frontend Forge `config`, element, or DOM variables. Inline [frontend locks](#frontend-locks) do not support templates in `active`. A lock can instead or additionally use `confirmation: true`, a confirmation string, or a mapping containing `title` and `text`.

The backend re-evaluates templated secure locks on Home Assistant state changes and notifies connected overlays when their access decision changes. If an overlay is temporarily unlocked, it applies a changed decision after the unlock interval ends.

If an overlay cannot subscribe to secure-lock updates, it remains blocked while UIX retries. Once the subscription is restored, UIX checks the current policy and updates the overlay.

Confirmation strings, including `title` and `text`, can contain Home Assistant templates. UIX renders them when the confirmation opens, using the standard `user`, `browser`, `panel`, and `hash` template variables. For a Forge lock, `config` contains the Forge configuration and `config.element` contains the forged element configuration. For a Broker lock, `config` is the target element's configuration when available, otherwise the lock directive configuration; for `locked_action`, it is the action data. A template error prevents the challenge from completing and is reported in the browser console.

```yaml
confirmation:
  title: First Lock
  text: "{{ entity_name(config.element.entity) }}"
```

### Secure lock definition options

| Key | Default | Description |
| --- | --- | --- |
| `code` or `pin` | — | PIN or passphrase; quote numeric values to preserve leading zeroes. |
| `users` | — | Names explicitly matched by this lock. |
| `except` | — | Names excluded from a general lock without a `users` list. |
| `admins` | `false` | Include administrators in addition to other matching users. |
| `active` | `true` | Boolean or backend template determining whether this entry is active. |
| `confirmation` | — | `true`, a message, or a mapping with `title` and `text`. Confirmation text is visible to the browser. |
| `retry_delay` | `0` | Delay between wrong attempts; UIX always applies at least one second. |
| `max_retries` | — | Wrong attempts before the extended delay and failure action. |
| `max_retries_delay` | `30s` | Delay after reaching `max_retries`. |
| `retry_action` | — | Backend action run after each wrong code. |
| `failed_action` | — | Backend action run when `max_retries` is reached. |

## Use a lock

```yaml
forge:
  sparks:
    - type: lock
      secure_locks: household
```

Use a list for multiple policies. The reserved `@allow` entry is an optional final fallback for users who have no matching lock:

```yaml
secure_locks:
  - household
  - guest
  - "@allow"
```

UIX selects among matching active locks first. A lock explicitly naming the user is more specific than a general lock; ties use list order. If no active lock matches, a matching inactive entry permits access. If there is no inactive match, `@allow` permits access; otherwise administrators bypass and other users are blocked. A missing ID, duplicate ID, misplaced `@allow`, invalid configuration, or unavailable backend leaves the element locked.

When someone tries to use a lock that cannot be resolved, UIX shows an error. Administrators are prompted to check the lock configuration and connection; other users are asked to contact their administrator. A normally blocked user does not receive a configuration error.

## Targeting specific elements with `for`

Like other sparks, `for` accepts the same [DOM navigation syntax](../../concepts/dom.md) as UIX styles, including `$` to cross shadow-root boundaries.

Here an entities row is the target for the lock.

```yaml
type: entities
grid_options:
  columns: 6
entities:
  - type: custom:uix-forge
    forge:
      mold: row
      sparks:
        - type: lock
          for: $ hui-generic-entity-row
          secure_locks: household
    element:
      entity: light.bed_light
```

??? example "Targeting example"
    ![Example output](../../assets/page-assets/forge/sparks/lock-for.gif)

!!! warning
    As rows in entities card are displayed inline (`display: inline`) deeper element targeting cannot take place as overlays do not work with elements which are displayed inline. This means that lock spark can only apply to an entire entity row.

### Badge targets

When a lock targets a `hui-badge`, including the usual `mold: badge` configuration, its overlay is attached to the rendered badge surface. The lock icon defaults to `left: 24px` with no vertical offset.

Set `icon_position` to control the icon precisely. An explicit `icon_position` replaces the badge default, so include `left: 24px` when adding a `top` or `bottom` offset and you want to retain the standard horizontal placement.

```yaml
type: custom:uix-forge
forge:
  mold: badge
  sparks:
    - type: lock
      icon_position:
        top: -10px
        left: 24px
      secure_locks: household
element:
  type: entity
  entity: sensor.backup_next_scheduled_automatic_backup
```

---

## Frontend locks

Use `locks` for the original frontend lock definitions. They are checked in the browser and remain supported. The configuration and codes are available to users who receive it, so use secure locks when the code must stay private. Do not configure both `locks` and `secure_locks` on the same lock; doing so fails closed.

For frontend `locks`, `active` must be a boolean. Only the boolean `false` makes an entry inactive; a template string is not evaluated and is treated as active. To make `active` depend on a Home Assistant template, define a secure lock and reference it with `secure_locks`.

```yaml
forge:
  sparks:
    - type: lock
      locks:
        - code: "1234"
          admins: true
      permissive: true
```

Frontend locks select the first matching active entry, or the first matching inactive entry if none are active. Without a match, `permissive: true` allows access; administrators also bypass by default. Frontend retry counts and delays are local to the browser, and retry and failed actions run as frontend Home Assistant actions. Secure locks use `secure_locks` and `"@allow"`, with retry state and actions on the backend.

When neither `locks` nor `secure_locks` is specified, the frontend uses an empty lock list. Administrators can access the element, and other users are blocked unless `permissive: true` is set. A blocked YAML tag in a frontend `code` or `pin` makes the lock invalid, so replace that reference with a supported value or move the lock to `secure_locks`.

If you tested an earlier prerelease using `backend_locks`, rename that key to `secure_locks`. The former key is invalid and leaves the lock closed.

## Retry actions

`retry_delay` and `max_retries_delay` accept milliseconds as numbers or strings such as `2s` and `1m`; `max_retries` sets the wrong-attempt threshold. UIX applies at least a one-second delay between incorrect attempts. Retry state is shared across clients for each Home Assistant user and lock while Home Assistant is running; it resets when Home Assistant restarts.

`retry_action` runs after a wrong code, and `failed_action` also runs when `max_retries` is reached. These are Home Assistant script action mappings, executed on the backend with the authenticated user's context. Native Home Assistant templates can access `user.id`, `user.name`, `user.is_admin`, `retry` and `browser_id`. The browser ID is client-provided and must not be used as an authorization decision.

```yaml
uix_locks:
  household:
    code: !secret household_lock_code
    max_retries: 3
    failed_action:
      action: persistent_notification.create
      data:
        title: UIX lock attempt
        message: "{{ user.name }} entered an incorrect code {{ retry }} times."
```

## Spark options

Use `for` to select the element to overlay. `action` chooses `tap`, `hold`, or `double_tap`; `duration` is the unlocked interval, defaulting to 3000 milliseconds. `code_dialog` accepts `title`, `submit_text`, and `cancel_text`. `icon_locked`, `icon_unlocked`, `icon_locked_color`, `icon_unlocked_color`, `icon_position`, and `icon_size` control the icon. `unlocked_action` can run a normal Home Assistant action against `entity`, or use `element_tap`, `element_hold`, or `element_double_tap` to dispatch the corresponding action of the forged element.

## Customizing the overlay appearance

The lock overlay respects a set of CSS custom properties. Set these on the forged element's `uix.style` (or in a theme) to customise the look:

The default stack order keeps the overlay below Home Assistant's dashboard header and sidebar when they share a stacking context. If card content appears above the overlay, adjust `--uix-lock-z-index` or the card's stacking context; a higher value can also place the overlay above the header.

For an `ha-list-item-button` target, UIX sets the target's overflow to visible while the lock is attached so an offset icon can extend beyond the row. When the last lock is removed, UIX restores the target's previous inline overflow settings unless another customisation has changed them in the meantime.

| CSS variable | Default | Description |
| --- | --- | --- |
| `--uix-lock-z-index` | `3` | Stack order of the overlay. |
| `--uix-lock-display` | `block` | CSS display of the lock overlay. Adjust for any positioning workarounds required with target element scenarios. |
| `--uix-lock-opacity` | `0.5` | Opacity of the overlay (icon and background combined). |
| `--uix-lock-background` | `transparent` | Background color of the overlay when locked. |
| `--uix-lock-background-unlocked` | `none` | Background color of the overlay when unlocked. Defaults to no background so `--uix-lock-background` does not bleed into the unlocked state. |
| `--uix-lock-background-blocked` | `--uix-lock-background` | Background color when the lock is permanently blocked (no unlock path, non-row molds). |
| `--uix-lock-border-radius` | `inherit` | Border radius of the overlay (inherits the target's). |
| `--uix-lock-icon-size` | `24px`; `12px` when target is `ha-tile-icon` | Size of the lock icon. Overrides any `icon_size` set in spark config. |
| `--uix-lock-icon-background` | `none` | Background of the lock icon element. Useful for adding a colored pill or circle behind the icon. |
| `--uix-lock-icon-background-unlocked` | `--uix-lock-icon-background` | Icon background when the lock is unlocked. Falls back to `--uix-lock-icon-background`. |
| `--uix-lock-icon-background-blocked` | `--uix-lock-icon-background` | Icon background when the lock is permanently blocked. Falls back to `--uix-lock-icon-background`. |
| `--uix-lock-icon-border-radius` | `none`; `50%` when target is `ha-tile-icon` | Border radius of the lock icon element. Use `50%` for a circle or a large value (e.g. `50px`) for a pill shape. |
| `--uix-lock-icon-padding` | `0`; `2px` when the target is ha-tile-info | Padding around the lock icon, creating space between the icon and its background. |
| `--uix-lock-icon-position` | `none` | CSS `translate` value applied to the icon (e.g. `30px 6px`). Useful for CSS-only positioning when `icon_position` is not set in config. |
| `--uix-lock-icon-fade-duration` | `2s` | Duration of the opacity fade when the lock icon fades away on unlock (only used when `icon_unlocked` is not set). |
| `--uix-lock-row-background` | `--uix-lock-background` | Background color of the overlay when the forge mold is `row`. |
| `--uix-lock-row-border-radius` | `--uix-lock-border-radius` | Border radius of the overlay when the forge mold is `row`. |
| `--uix-lock-row-outlined-blocked` | `none` | CSS `outline` value applied to the overlay in row mold when the lock is permanently blocked. |
| `--uix-lock-cursor` | `pointer` | Cursor shown on the overlay in all states. Overridden by the state-specific variables below. |
| `--uix-lock-cursor-locked` | `--uix-lock-cursor` | Cursor shown when the overlay is locked. |
| `--uix-lock-cursor-unlocked` | `--uix-lock-cursor` | Cursor shown when the overlay is unlocked. |
| `--uix-lock-cursor-blocked` | `--uix-lock-cursor` | Cursor shown when the lock is permanently blocked (no unlock path). |

### Styling examples

#### Overlay backgrounds

Using UIX Styling to apply a locked background, unlocked background and reduced opacity. A locked icon is also used in this example.

```yaml
type: entities
grid_options:
  columns: 6
entities:
  - type: custom:uix-forge
    forge:
      mold: row
      sparks:
        - type: lock
          for: $ hui-generic-entity-row
          duration: 5s
          icon_unlocked: mdi:lock-open-variant-outline
          secure_locks: household
      uix:
        style: |
          :host {
            --uix-lock-background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 24 24'%3E%3Cpath fill='red' fill-opacity='.18' d='M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z'/%3E%3C/svg%3E") 0 0/20px 20px repeat, rgba(200,0,0,0.08);
            --uix-lock-background-unlocked: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 24 24'%3E%3Cpath fill='green' fill-opacity='.08' d='M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z'/%3E%3C/svg%3E") 0 0/20px 20px repeat, rgba(0,200,0,0.04);
            --uix-lock-opacity: 1;
            --uix-lock-border-radius: 8px;
          }
    element:
      entity: light.bed_light
```

??? example "Styling example"
    ![Example output](../../assets/page-assets/forge/sparks/lock-styling.gif)

#### Locked icon when target is a tile icon

Using UIX Styling to apply lock icon background. Here the lock is applied to a tile icon and UIX Styling used to make lock appear like a tile badge.

```yaml
type: custom:uix-forge
forge:
  mold: card
  sparks:
    - type: lock
      for: hui-tile-card $ ha-tile-icon
      icon_unlocked: mdi:lock-open-outline
      duration: 5s
      secure_locks: household
  uix:
    style: |
      :host {
        --uix-lock-opacity: 1;
        --uix-lock-icon-color: white;
        --uix-lock-icon-background: red;
        --uix-lock-icon-background-unlocked: green;
      }
element:
  type: tile
  entity: light.bed_light
```

??? example "Styling example"
    ![Example output](../../assets/page-assets/forge/sparks/lock-styling-tile-badge.gif)

---

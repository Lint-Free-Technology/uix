---
title: Frontend states throttling (removed)
description: Migration guidance for the removed frontend states throttling feature.
---
# Frontend states throttling (removed)

UIX frontend states throttling and its integration options have been removed. Home Assistant now handles state updates using per-entity subscriptions, and the previous UIX view throttle is no longer effective with current Home Assistant frontend changes.

Saved throttle settings are ignored; no action is needed for those settings. Other performance settings remain available.

Remove any browser actions, dashboard buttons, or scripts that call `window.uixCoordinator.setThrottleOverride()` or read `hassThrottleEnable` or `hassThrottleMs`. Those APIs have been removed and calls to the method can produce JavaScript errors.

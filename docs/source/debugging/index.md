# Debugging

- [Debugging - cards](./cards.md)
- [Debugging - templates](./templates.md)
- [Debugging - clearing cache](./cache.md)

See also [DOM inspection helpers](../concepts/dom.md#dom-inspection-helpers) for information on `uix_tree()`, `uix_style_path()` / `uix_path()`, `uix_forge_path()`, `uix_broker_path()`, and `uix_broker_absolute_path()` console helpers.

Client-supplied UIX log messages in the Home Assistant log identify the authenticated user. Each message is limited to 1,000 characters, including a truncation marker where needed, and non-printable characters are replaced with spaces. UIX logs up to 20 messages per 60-second window per WebSocket connection; further messages are dropped with at most one suppression notice per window. Enabling `window.uix_log` can produce messages faster than this limit, so the Home Assistant log may omit debug messages; the browser console still receives them. A fixed window can allow bursts across its boundary, and reconnecting starts a new window. This limit does not prevent traffic flooding the Home Assistant WebSocket itself.

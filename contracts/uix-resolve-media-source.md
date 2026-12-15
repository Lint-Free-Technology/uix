# UIX media-source resolver contract

## Status and scope

This proposed contract defines the `media-source` implementation of the [UIX style resolver contract](uix-resolve.md). It is intended for review before implementation and does not alter existing Forge spark behaviour.

## Arguments

```text
$uix_resolve("media-source://...", media-source, "fallback"[, "refresh-interval"])
```

The source must be a Home Assistant media-source identifier beginning with `media-source://`. The optional first resolver-specific argument is a positive refresh interval. Its proposed syntax is a number followed by `s`, `m`, `h`, or `d`, for seconds, minutes, hours, or days, respectively; for example, `"6h"`. The default is `"23h"`. Additional arguments, malformed durations, zero, and negative durations are invalid and leave the directive on its fallback with a warning. Minimum and maximum accepted intervals are open for review before implementation.

## Resolution and refresh

Resolve through the current browser user's Home Assistant connection using `media_source/resolve_media` and the configured `media_content_id`. Use the returned URL as supplied; do not manufacture a local media path, assume that all providers are local, or assume that a resolved URL is always signed. Home Assistant's response does not generally provide HTTP response headers or a provider expiry timestamp.

The default refresh interval follows the current Home Assistant frontend's 23-hour resolver cache policy for its 24-hour signed URLs. It is a scheduling default, not a guarantee about a third-party provider's URL lifetime. A user may choose a shorter interval for a provider; UIX cannot guarantee validity when the provider expires a URL sooner than the configured interval or when a token is revoked or Home Assistant restarts.

After successful resolution, refresh before the configured interval elapses, with enough scheduling margin to account for normal timer delay. Re-resolve after a Home Assistant connection is restored, and on return from a suspended or hidden tab when the refresh deadline has passed. Deduplicate concurrent requests for the same resource and options. Refreshing produces a new resource value only when it succeeds; consumers must be notified when that value changes.

On an initial failure, retain the fallback and retry with bounded backoff while subscribed. On a refresh failure, retain the previous URL only while it is within its configured refresh interval; once that interval has elapsed without a successful refresh, publish the fallback and continue bounded retries. An unavailable connection must not trigger a tight retry loop. A successful retry replaces the fallback. When the final subscriber leaves, cancel pending timers and prevent late results from restarting work or notifying former subscribers.

## Security and diagnostics

Resolution uses the active user's Home Assistant connection. Resolved URLs may grant access to private media and must not be included in resolver logs or diagnostics. Failures should identify the resolver, source, and operation without exposing a returned URL or authentication token. The fallback remains a user-provided URL and is not implicitly private.

## Verification

Implementation coverage must include Home Assistant and provider URLs, default and explicit intervals, invalid options, shared subscriptions, initial and refresh failures, retry and reconnection, visibility restoration, cancellation, and out-of-order responses. Tests must not assume that HTTP headers expose expiry.

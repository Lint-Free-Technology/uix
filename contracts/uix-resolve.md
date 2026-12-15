# UIX style resolver contract

## Status and scope

This is a proposed contract for review. It defines `$uix_resolve()` for CSS processed by UIX Styling, including static and templated styles and the non-Lit frame stylesheet path. It does not describe implemented behaviour.

Resolution takes place after any Home Assistant template rendering and before UIX applies the resulting CSS. Template subscriptions, cached template results, Forge configuration values, and other non-style template consumers remain unchanged. CSS not processed by a participating UIX style consumer is outside this contract.

## Directive and output

```text
$uix_resolve("source", resolver-name, "fallback"[, resolver-option ...])
```

The source and fallback are required quoted strings. The resolver name is an unquoted identifier. Additional positional options belong to the selected resolver, which defines their number, syntax, defaults, and validation. The fallback is a URL string, not a complete CSS `url(...)` expression. Resolvers initially produce URL strings; the framework serializes either URL as one safely escaped CSS string, including quotes.

```css
ha-card {
  background: url($uix_resolve("media-source://media_source/local/room.jpg", media-source, "/local/fallback.jpg", "6h")) center / cover;
}
```

The directive can also supply a standalone CSS custom-property value. It is processed in UIX style text, not inside CSS comments or quoted CSS strings. It is not a browser or Jinja function. A scanner must correctly handle quoted arguments, escapes, whitespace, multiple directives and surrounding CSS functions; splitting on commas or using a simple regular expression is insufficient.

Each directive emits its fallback immediately, without waiting for a network request. Once resolved, it emits the current URL and republishes the stylesheet when that URL changes. UIX preserves all other CSS text and supports independent directives within one stylesheet. An empty fallback is permitted and emits an empty CSS string.

For a syntactically valid directive with an unknown resolver or invalid arguments, UIX emits the fallback and a diagnostic. A malformed directive is left unchanged and warned about; valid directives elsewhere continue to operate. Diagnostics must not expose resolved URLs or authentication tokens.

## Consumers and lifecycle

Each participating style consumer retains the latest raw style text and its expanded result separately. Both static styles and Jinja-rendered updates use the same style-resolution path. A template error continues to follow existing template error behaviour.

The consumer subscribes to resources referenced by its current style, replaces obsolete subscriptions when the style changes, and releases all subscriptions when disconnected or cleared. An asynchronous response from an old source, style generation, or disconnected consumer must not republish stale CSS. Rebinding the same resource must not permit an earlier request to overwrite a newer result.

Equivalent resolver requests may share an in-flight request, current result, and refresh schedule across consumers. The resource identity includes the resolver, source, and normalized resolver-specific options; the fallback is per directive and is not part of that identity. Resolution failure for one resource must not prevent other resources from updating. Resources and timers are released after their final subscriber leaves, subject to any bounded reuse cooldown.

When an expanded stylesheet changes, the normal style consumer update mechanism is used. In particular, drawer stylesheet updates must continue to trigger the existing view-background lifecycle after styles are applied. A style update from a resolver must not cause an unbounded render or resolution loop.

## Resolver responsibilities

Each resolver owns source and option validation, resolution, refresh and retry policy, and resolver-specific diagnostics. The shared layer owns directive parsing, CSS string serialization, resource subscription management, style regeneration, and cleanup. The [media-source resolver contract](uix-resolve-media-source.md) defines the first resolver.

## Verification

Implementation coverage must include static and templated styles, multiple directives and consumers, escaped and malformed arguments, unknown resolvers, changing sources, out-of-order results, teardown, and updates to the drawer and frame stylesheet paths. Existing template and non-style Forge behaviour must remain unchanged.

# Quote Generator

## Application Overview

A single-page quote generator that shows a quotation and its author, and fetches
a new one on demand. It is offline-first: a bundled set of quotes is painted
immediately on load, and a live quote from a remote API replaces it only once
one has actually arrived. The page therefore never sits on a loading state, and
works with no network at all.

There is no backend, no build step and no third-party code.

## Key Features

- **Instant first paint** from a bundled quote set — no loading spinner, no
  empty state.
- **Remote quotes** from a public API, with the next one prefetched in the
  background so a click renders in a single step.
- **Graceful degradation** — if the network is unavailable or the API fails, the
  app keeps serving bundled quotes instead of breaking.
- **Request timeout** — a hung connection is aborted rather than leaving the
  button disabled indefinitely.
- **Copy to clipboard** and **share to X/Twitter** via a prefilled intent URL.
- **Light and dark themes** driven by the operating-system preference, including
  matching browser chrome via per-scheme `theme-color`.
- **Accessible** — quote and author share one `aria-live` region with
  `aria-atomic`, so both are announced together as a single update; decorative
  artwork is hidden from assistive technology.
- **Restricted egress** via a Content Security Policy that limits `connect-src`
  to the quote API and blocks plugins, base-URI changes and form submission.

## Technology Stack

| Layer | Technology |
|---|---|
| Markup | HTML5, inline SVG icons, inline SVG favicon |
| Styling | CSS3 — custom properties, `prefers-color-scheme`, keyframe animation |
| Logic | Vanilla JavaScript (ES2020+), strict mode |
| Browser APIs | `fetch`, `AbortController`, Clipboard |
| External service | [DummyJSON](https://dummyjson.com) — `dummyjson.com/quotes/random` |
| Dependencies | None |
| Build tooling | None |

## Technical Implementation

**Offline-first rendering.** The decision that shapes the whole app is that a
remote quote is never awaited on the render path. `render()` paints the
already-fetched remote quote if one is parked in the buffer, and otherwise a
bundled quote — so it always completes synchronously. Fetching is a separate
concern that fills that buffer for next time. This replaced an earlier design
that fetched on load with no `catch` block: when the previous API's TLS
certificate expired, the page sat on "Loading…" permanently.

**Prefetching.** After each render, `prefetch()` requests the next remote quote
and parks it, guarded by flags so overlapping clicks cannot start duplicate
requests or discard a buffered result. A click therefore spends no time waiting
on the network in the common case.

**Timeout handling.** `fetch()` has no timeout of its own, so each request
carries an `AbortController` that is tripped on a timer; an aborted or failed
prefetch simply leaves the buffer empty, which falls back to a bundled quote
rather than surfacing an error.

**Progress indication.** An indeterminate bar is shown only while a remote
request is genuinely in flight, and is hidden from assistive technology since
the live region already announces the result.

**Sharing.** The share URL is built with `encodeURIComponent` over the quote
text, and the link carries `rel="noopener noreferrer"` alongside
`target="_blank"`.

**Content Security Policy note.** The policy deliberately omits `default-src`
and `script-src`. Under the `file://` protocol the page has an opaque origin, so
`'self'` would not match and the page's own script would be blocked; the policy
instead constrains the directives that remain meaningful in both contexts.

## Installation & Execution

No dependencies and no build. The app works offline; a network connection only
upgrades it to live quotes.

```bash
# Open directly
start index.html                 # Windows
open index.html                  # macOS
xdg-open index.html              # Linux
```

```bash
# Or serve it (recommended — CSP is enforced as in production)
npx serve .                      # http://localhost:3000
python3 -m http.server 8000      # http://localhost:8000
```

To deploy, publish the directory as a static site; no configuration is needed.

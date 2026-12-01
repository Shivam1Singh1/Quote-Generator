# Quote Generator

A single-page web app that shows a quotation on demand, with copy-to-clipboard and share actions.

The app is **offline-first**: it renders instantly from a collection bundled in the source, and fetches the *next* remote quote in the background so each press swaps the quote exactly once, with no wait and no flicker. A dead, slow or blocked API degrades the experience rather than breaking it.

No build step, no dependencies, no framework — three static files.

---

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Running the application](#running-the-application)
- [How it works](#how-it-works)
- [Configuration](#configuration)
- [Accessibility](#accessibility)
- [Security](#security)
- [Browser support](#browser-support)
- [Known limitations](#known-limitations)

---

## Features

| Feature | Detail |
|---|---|
| **Works without a network** | 16 quotations are bundled in `script.js`, so the page is never empty. |
| **Live refresh** | The next remote quote is prefetched in the background, so a press renders it instantly. The status line always states which source is on screen. |
| **One change per press** | Exactly one quote swap per click — the quote on screen is never replaced a second time behind the user's back. |
| **No immediate repeats** | The local picker never shows the same bundled quote twice in a row. |
| **Share** | Opens an X (Twitter) intent with the quote and author, percent-encoded. |
| **Copy** | Writes to the clipboard via the Clipboard API. Where that is unavailable it *selects the quote* and prompts for <kbd>Ctrl</kbd>+<kbd>C</kbd>, so the keystroke actually copies something. |
| **Request timeout** | A hung connection is aborted after 6 s rather than leaving the button disabled. |
| **Light and dark themes** | Driven by `prefers-color-scheme`; both palettes meet WCAG 2.1 AA contrast. |
| **Responsive** | Fluid type and spacing via `clamp()`; verified down to 360 px, where the actions wrap to two rows. |
| **Loading indicator** | An indeterminate bar across the top of the card while a remote request is in flight. |
| **Icon buttons** | Inline SVG icons that inherit `currentColor`, so they re-theme without a second asset. |
| **Reduced-motion aware** | Backdrop drift, card entrance, fade-in, loading sweep and hover lift are all suppressed under `prefers-reduced-motion: reduce`. |

---

## Technology stack

| Layer | Technology |
|---|---|
| Markup | HTML5, inline SVG icons |
| Styling | CSS3 — custom properties, `prefers-color-scheme`, `clamp()`, radial-gradient backdrop, keyframe animations |
| Logic | Vanilla JavaScript (ES2020+), no framework |
| External API | [DummyJSON](https://dummyjson.com) — `https://dummyjson.com/quotes/random` (no API key) |
| Browser APIs | `fetch`, `AbortController`, `navigator.clipboard`, `Selection` / `Range` |
| Build tooling | None — static files, zero dependencies |

---

## Project structure

```
Quote-Generator/
├── index.html      Markup, meta/CSP, favicon, live region, action buttons
├── style.css       Theme tokens, card layout, button and focus styles
├── script.js       Bundled collection, remote fetch, share/copy handling
├── .gitignore      OS, editor, env and build artefacts
├── README.md       This file
├── download.png    Legacy asset — unreferenced (see Known limitations)
└── icon.png        Legacy asset — unreferenced (see Known limitations)
```

`index.html` sits at the repository root so the app can be published to GitHub Pages as-is, with no path configuration.

---

## Running the application

The app is a static page. There is nothing to install or build.

**Open it directly**

```bash
start index.html     # Windows
open index.html      # macOS
xdg-open index.html  # Linux
```

**Or serve it** (recommended — enables the Clipboard API, see below)

```bash
npx serve .
# or
python -m http.server 8000
```

Then visit <http://localhost:8000>.

> **Clipboard note.** `navigator.clipboard` requires a *secure context*. Copy works on `https://` and on `localhost`. On a `file://` origin the app falls back to selecting the quote and showing a <kbd>Ctrl</kbd>+<kbd>C</kbd> hint.

The app is fully usable offline; a connection only enables the live refresh.

---

## How it works

### The prefetch cycle

`nextQuote()` runs on load and on every **New quote** press, and **renders exactly once per call**:

1. If a prefetched remote quote is waiting in the buffer, it is rendered and the buffer is emptied. Status line: *"Fresh from dummyjson.com"*.
2. Otherwise a bundled quote is rendered immediately — so there is never a loading placeholder. Status line: *"From the built-in collection"*, or *"Offline — using the built-in collection"* if the last request failed.
3. Either way, `prefetch()` then refills the buffer in the background, guarded by an `AbortController` timeout. The card carries an `is-loading` class for the duration, which reveals the progress bar.

`prefetch()` **never renders**, so an in-flight request cannot disturb the quote already on screen. That is what guarantees one visible change per press.

The first paint therefore always comes from the bundled collection (nothing has been prefetched yet); every press after that serves a remote quote whenever the network has kept up.

> **Why it works this way.** An earlier version painted a bundled quote and then replaced it with the remote one a moment later. That meant two quote changes per click — a quote you had started reading would be swapped out from under you. Prefetching keeps the instant response *and* the live quotes without the double render.

### Interface notes

- Each action button contains an SVG icon plus a `.button__label` span. The copy feedback writes to **that span**, never to `button.textContent` — the latter would delete the icon along with the old label.
- The fade animation is applied to the `.quote-body` wrapper rather than the `<blockquote>`, so the attribution fades in with the quote.
- The backdrop wash, progress bar and oversized watermark glyph are decorative and carry `aria-hidden="true"`.

> **Note on the previous API.** This app originally fetched from `api.quotable.io`. That host's TLS certificate has expired, so the request fails in every browser — and the original code had no `catch`, so the page sat on "Loading..." forever. The remote source was moved to DummyJSON and the bundled collection was added so the page no longer depends on any single service being up.

### Function reference

| Function | Responsibility |
|---|---|
| `randomLocal()` | Picks a bundled quote, avoiding an immediate repeat |
| `fetchRemote()` | Requests a remote quote with a timeout; type-checks the response |
| `prefetch()` | Refills the remote buffer in the background; renders nothing |
| `quoteAsText(quote)` | Single source of truth for the `"quote" — author` string used by copy and share |
| `show(quote, source)` | Paints quote, author, status line and share link; restarts the fade |
| `nextQuote()` | Renders one quote — buffered remote if available, otherwise bundled — then triggers a prefetch |
| `selectQuoteText()` | Selects the quote in the DOM for the manual-copy fallback |
| `flashCopyLabel(label)` | Writes transient feedback into the copy button's label span, on a single debounced timer |

---

## Configuration

| Constant | File | Default | Purpose |
|---|---|---|---|
| `LOCAL_QUOTES` | `script.js` | 16 entries | The bundled collection — add your own here |
| `REMOTE` | `script.js` | `https://dummyjson.com/quotes/random` | Live source |
| `REQUEST_TIMEOUT` | `script.js` | `6000` ms | Abort threshold for the remote request |
| `LABEL_RESET_DELAY` | `script.js` | `1600` ms | How long copy feedback stays on the button |

If you change `REMOTE`, update two things to match: the response mapping in `fetchRemote()`, and the `connect-src` directive in the `index.html` CSP — otherwise the browser will block the request.

Theme colours are CSS custom properties at the top of `style.css`. Any replacement should be re-checked for contrast (see [Accessibility](#accessibility)).

---

## Accessibility

- The quote and its attribution share one `aria-live="polite"` / `aria-atomic="true"` region, so a screen reader announces the quote **and** the author as a unit when content changes.
- The status line is a `role="status"` region.
- The share link carries an `aria-label` ("Share this quote on X (Twitter)") because "Share" alone lacks context out of the page flow.
- `:focus-visible` draws a 2 px offset outline on every interactive element.
- Secondary buttons use a dedicated `--border-interactive` token that meets the 3:1 non-text contrast rule (WCAG 1.4.11); the faint `--line` token is reserved for decorative separation.
- Text colours meet WCAG 2.1 AA (4.5:1) in both themes — measured, not estimated:

  | Pair | Ratio |
  |---|---|
  | Primary button ink on accent (light) | 4.92:1 |
  | Primary button ink on accent (dark) | 7.69:1 |
  | Muted text on card (light) | 5.69:1 |
  | Muted text on card (dark) | 6.68:1 |
  | Accent rule / focus ring on card (light) | 4.92:1 |
  | Accent rule / focus ring on card (dark) | 6.90:1 |

- A `<noscript>` block explains the page's dependency on JavaScript instead of leaving a permanent "Loading…".

---

## Security

The page loads **no third-party script, stylesheet or font**, so there is no supply-chain surface. Remote quote text is inserted with `textContent` (never `innerHTML`) and percent-encoded with `encodeURIComponent` before going into the share URL, so a hostile API response cannot inject markup or forge URL parameters.

`index.html` ships a `<meta>` CSP limited to directives that work on a `file://` origin:

```
object-src 'none'; base-uri 'none'; form-action 'none';
connect-src https://dummyjson.com
```

`default-src` / `script-src 'self'` are deliberately **omitted**: a document opened over `file://` has an opaque origin, so `'self'` matches nothing and the local script and stylesheet would be blocked — breaking the documented "just open the file" workflow.

**When hosting the app, send these as real HTTP response headers instead** — they are stricter, and `frame-ancestors` is ignored in a `<meta>` tag:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self';
                         img-src 'self' data:; connect-src https://dummyjson.com;
                         base-uri 'none'; form-action 'none'; frame-ancestors 'none'
Referrer-Policy: no-referrer
X-Content-Type-Options: nosniff
```

The outbound share link uses `rel="noopener noreferrer"`, so the opened tab cannot reach back via `window.opener`.

---

## Browser support

Any current version of Chrome, Edge, Firefox or Safari. Requires `fetch`, `AbortController` and optional chaining. `100dvh` is used for viewport height, with a `100vh` fallback for older engines.

---

## Known limitations

- **The first quote is always a bundled one.** Nothing has been prefetched at page load, so the opening quote comes from the local collection; the first press onward serves remote quotes. Waiting on the network for the first paint would reintroduce a loading state.
- **Rapid presses fall back to the bundled list.** The buffer holds one quote, so clicking faster than the network can refill it yields local quotes until it catches up. Each press still renders exactly once.
- **`download.png` and `icon.png` are unreferenced.** Both are Twitter bird logos from the original build; `download.png` was the icon inside the old "Tweet" button. The current Share button is text-only and the favicon is an inline SVG. They are retained pending a decision — they are safe to delete.
- **No automated tests.** The app has no test harness; changes are verified by loading the page.
- **No licence file.** Add a `LICENSE` to clarify reuse terms.

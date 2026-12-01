"use strict";

// Offline-first quote generator: paints a bundled quote instantly, then upgrades to a live one if the network cooperates. The original fetched api.quotable.io, whose TLS certificate has expired, with no catch block, so the page sat on "Loading..." forever.

const LOCAL_QUOTES = [
    { content: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { content: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
    { content: "It always seems impossible until it's done.", author: "Nelson Mandela" },
    { content: "Programs must be written for people to read, and only incidentally for machines to execute.", author: "Harold Abelson" },
    { content: "The best way to predict the future is to invent it.", author: "Alan Kay" },
    { content: "Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away.", author: "Antoine de Saint-Exupéry" },
    { content: "Fall seven times, stand up eight.", author: "Japanese proverb" },
    { content: "Make it work, make it right, make it fast.", author: "Kent Beck" },
    { content: "What we know is a drop, what we don't know is an ocean.", author: "Isaac Newton" },
    { content: "The journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
    { content: "Talk is cheap. Show me the code.", author: "Linus Torvalds" },
    { content: "Everything should be made as simple as possible, but not simpler.", author: "Albert Einstein" },
    { content: "Creativity is intelligence having fun.", author: "Albert Einstein" },
    { content: "First, solve the problem. Then, write the code.", author: "John Johnson" },
    { content: "A person who never made a mistake never tried anything new.", author: "Albert Einstein" },
    { content: "Courage is resistance to fear, mastery of fear — not absence of fear.", author: "Mark Twain" },
];

// A source that is actually reachable today; if it stops working the app degrades to the bundled list instead of breaking.
const REMOTE = "https://dummyjson.com/quotes/random";
const REQUEST_TIMEOUT = 6000;
const LABEL_RESET_DELAY = 1600;

const cardEl = document.querySelector(".quote-box");
const quoteEl = document.getElementById("quote");
const authorEl = document.getElementById("author");
const quoteBodyEl = document.getElementById("quote-body");
const newButton = document.getElementById("new-quote");
const copyButton = document.getElementById("copy");
const tweetLink = document.getElementById("tweet");
const sourceEl = document.getElementById("source");

// Each button holds an icon beside its text, so the label needs its own span: writing to button.textContent would delete the icon along with the old label.
const copyLabelEl = copyButton.querySelector(".button__label");

let current = null;
let lastLocalIndex = -1;
let copyResetTimer = null;

// The next remote quote is fetched ahead of time and parked here, so a click can render it in one step.
let buffered = null;
let prefetching = false;
let remoteFailed = false;

function randomLocal() {
    // Avoid repeating the quote that is already on screen.
    let index;
    do {
        index = Math.floor(Math.random() * LOCAL_QUOTES.length);
    } while (LOCAL_QUOTES.length > 1 && index === lastLocalIndex);

    lastLocalIndex = index;
    return LOCAL_QUOTES[index];
}

async function fetchRemote() {
    // fetch() has no timeout of its own; without this a hung connection would leave the button disabled indefinitely.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
        const response = await fetch(REMOTE, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        // Checking the type rather than truthiness: a malformed payload should fall back to the bundled list, not render "[object Object]".
        const content = typeof data?.quote === "string" ? data.quote.trim() : "";
        if (!content) throw new Error("Unexpected response shape");

        const author = typeof data.author === "string" && data.author.trim()
            ? data.author.trim()
            : "Unknown";

        return { content, author };
    } finally {
        clearTimeout(timeout);
    }
}

function quoteAsText(quote) {
    return `"${quote.content}" — ${quote.author}`;
}

function show(quote, source) {
    current = quote;

    quoteEl.textContent = quote.content; // never innerHTML
    authorEl.textContent = quote.author;
    sourceEl.textContent = source;

    // Encoded; the original concatenated raw text into the URL, truncating quotes containing "&", "#" or "?".
    tweetLink.href =
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(quoteAsText(quote))}`;

    // The animation runs on the wrapper so the author fades in with the quote.
    quoteBodyEl.classList.remove("is-fading");
    void quoteBodyEl.offsetWidth; // restart the animation
    quoteBodyEl.classList.add("is-fading");
}

// Fills the buffer in the background. Never renders, so it cannot disturb the quote on screen.
function prefetch() {
    if (prefetching || buffered) return;

    prefetching = true;
    cardEl.classList.add("is-loading");

    fetchRemote()
        .then((quote) => {
            buffered = quote;
            remoteFailed = false;
        })
        .catch(() => {
            // Network, timeout or bad payload; the next click falls back to the bundled list.
            buffered = null;
            remoteFailed = true;
        })
        .finally(() => {
            prefetching = false;
            cardEl.classList.remove("is-loading");
        });
}

// Renders exactly once per call: the already-fetched remote quote if there is one, otherwise a bundled quote.
function nextQuote() {
    if (buffered) {
        const quote = buffered;
        buffered = null;
        show(quote, "Fresh from dummyjson.com");
    } else {
        show(randomLocal(), remoteFailed
            ? "Offline — using the built-in collection"
            : "From the built-in collection");
    }

    prefetch();
}

// The clipboard API needs a secure context; the old code said "Press Ctrl+C" without selecting anything, so the keystroke copied whatever was selected before. Selecting the quote makes that advice true.
function selectQuoteText() {
    const selection = window.getSelection();
    if (!selection || !quoteBodyEl) return false;

    const range = document.createRange();
    range.selectNodeContents(quoteBodyEl);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
}

function flashCopyLabel(label) {
    copyLabelEl.textContent = label;

    // A second click used to leave the first click's timer running, resetting the label to "Copy" while the newer "Copied" was still due; one timer, cleared on every press.
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
        copyLabelEl.textContent = "Copy";
    }, LABEL_RESET_DELAY);
}

copyButton.addEventListener("click", async () => {
    if (!current) return;

    const text = quoteAsText(current);

    try {
        if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
        await navigator.clipboard.writeText(text);
        flashCopyLabel("Copied");
    } catch {
        flashCopyLabel(selectQuoteText() ? "Press Ctrl+C" : "Copy failed");
    }
});

newButton.addEventListener("click", nextQuote);

nextQuote();

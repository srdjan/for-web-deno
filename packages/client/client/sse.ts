// Server-Sent Events island. HTMX 4 dropped the v2 `defineExtension` API that
// htmx-ext-sse registered through, so this replaces the extension with a small
// native EventSource binding. It reads the same declarative attributes the
// channel views already use:
//
//   sse-connect="/events?channel=ID"  - element opens an EventSource
//   sse-swap="event-name"             - element swaps that event's data in
//   hx-target="#selector"             - where to put it (default: the element)
//   hx-swap="beforeend|innerHTML|..." - how to put it (default: innerHTML)
//
// Connections are keyed by their element + URL: a plain message-list swap
// keeps the channel section mounted, so the stream is not torn down; a
// navigation that removes or re-points the section reconnects on the next
// htmx:afterSwap.

type Connection = { readonly url: string; readonly source: EventSource };

const connections = new Map<Element, Connection>();

function resolveTarget(el: Element): Element {
  const selector = el.getAttribute("hx-target");
  if (selector) return document.querySelector(selector) ?? el;
  return el;
}

// Event payloads come from our own same-origin /events stream; message bodies
// are GFM-sanitized server-side (allowIframes:false). Parsing to DOM nodes and
// inserting them - rather than assigning an HTML string - keeps the swap a
// node operation and never re-runs inline scripts.
function parseFragment(html: string): DocumentFragment {
  return document.createRange().createContextualFragment(html);
}

function applySwap(target: Element, mode: string, html: string): void {
  switch (mode) {
    case "none":
      return;
    case "beforeend":
      target.append(parseFragment(html));
      return;
    case "afterbegin":
      target.prepend(parseFragment(html));
      return;
    case "outerHTML":
      target.replaceWith(parseFragment(html));
      return;
    default:
      target.replaceChildren(parseFragment(html));
  }
}

function swapElements(root: Element): Element[] {
  const els = root.hasAttribute("sse-swap") ? [root] : [];
  return els.concat([...root.querySelectorAll("[sse-swap]")]);
}

function open(el: Element): void {
  const url = el.getAttribute("sse-connect");
  if (!url) return;

  const source = new EventSource(url);
  // A permanently closed stream (server gone, auth lost) is dropped so the
  // next sync() re-opens it; transient drops keep retrying on their own.
  source.addEventListener("error", () => {
    if (source.readyState === EventSource.CLOSED) connections.delete(el);
  });
  for (const swapEl of swapElements(el)) {
    const eventName = swapEl.getAttribute("sse-swap");
    if (!eventName) continue;
    const mode = swapEl.getAttribute("hx-swap") ?? "innerHTML";
    source.addEventListener(eventName, (event) => {
      applySwap(resolveTarget(swapEl), mode, (event as MessageEvent).data);
    });
  }
  connections.set(el, { url, source });
}

function sync(): void {
  for (const [el, conn] of connections) {
    if (!document.contains(el) || el.getAttribute("sse-connect") !== conn.url) {
      conn.source.close();
      connections.delete(el);
    }
  }
  for (const el of document.querySelectorAll("[sse-connect]")) {
    if (!connections.has(el)) open(el);
  }
}

document.addEventListener("DOMContentLoaded", sync);
if (document.readyState !== "loading") sync();

// Re-scan after HTMX swaps add or remove channel views.
document.addEventListener("htmx:afterSwap", sync);

export {};

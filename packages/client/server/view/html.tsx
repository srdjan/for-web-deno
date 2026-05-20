/** @jsxImportSource @stoat/hsx */
import { render, type VNode } from "@stoat/hsx";
import type { HtmxRequest } from "../http/htmx.ts";
import { RootLayout } from "./layout/RootLayout.tsx";

export type View = {
  readonly title: string;
  // Inner content placed inside `<main id="main">` for full-page renders, and
  // returned verbatim for HTMX fragment swaps targeting #main.
  readonly body: VNode;
  // Optional full-document override. Used when the view supplies its own
  // shell (e.g. AppShell with rail + sidebar) and the auto-wrap in main is
  // unwanted. HTMX fragments still render `body`, not `document`.
  readonly document?: VNode;
};

// Re-exported alias for legacy callers; new code should use `View`.
export type Page = View;

export function renderPage(view: View, htmx: HtmxRequest): string {
  if (htmx.isHtmx && htmx.requestType !== "history-restore") {
    return render(view.body);
  }
  const document = view.document ?? (
    <main id="main" hx-history-elt>{view.body}</main>
  );
  return `<!DOCTYPE html>${
    render(RootLayout({ title: view.title, children: document }))
  }`;
}

export function redirect(location: string, headers = new Headers()): Response {
  headers.set("location", location);
  return new Response(null, { status: 303, headers });
}

export function htmlResponse(
  view: View,
  htmx: HtmxRequest,
  init: ResponseInit = {},
): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(renderPage(view, htmx), { ...init, headers });
}

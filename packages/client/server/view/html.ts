import type { HtmxRequest } from "../http/htmx.ts";

export type Page = {
  title: string;
  body: string;
};

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderPage(page: Page, htmx: HtmxRequest): string {
  if (htmx.isHtmx && htmx.requestType !== "history-restore") {
    return page.body;
  }

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="theme-color" content="#101418" />
    <title>${escapeHtml(page.title)}</title>
    <link rel="shortcut icon" type="image/png" href="/assets/web/icon.ico" />
    <script src="/assets/htmx-4.0.0-beta3.min.js"></script>
    <script>htmx.config.metaCharacter = "-";</script>
    <style>
      :root {
        color-scheme: dark light;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #101418;
        color: #eef2f4;
      }
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; }
      a { color: inherit; }
      button, input { font: inherit; }
      .auth-page {
        min-height: 100vh;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        place-items: center;
        padding: 24px;
        background:
          radial-gradient(circle at 20% 20%, rgba(122, 192, 255, 0.16), transparent 30%),
          linear-gradient(135deg, #101418 0%, #182027 55%, #11181e 100%);
      }
      .auth-panel {
        width: min(440px, 100%);
        padding: 28px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        background: rgba(18, 24, 30, 0.92);
        box-shadow: 0 18px 70px rgba(0, 0, 0, 0.32);
      }
      .brand {
        margin: 0 0 20px;
        font-size: 28px;
        line-height: 1.1;
        font-weight: 800;
      }
      .muted { color: #aeb9c2; }
      .stack { display: grid; gap: 14px; }
      .actions { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
      .field { display: grid; gap: 6px; }
      .field label { color: #d8e0e6; font-size: 14px; }
      .field input {
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: #0d1216;
        color: #eef2f4;
      }
      .button {
        min-height: 42px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 9px 14px;
        border: 0;
        border-radius: 6px;
        background: #a9d4ff;
        color: #07121d;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
      }
      .button.secondary { background: #26313b; color: #eef2f4; }
      .button.text { background: transparent; color: #cfe5ff; padding-inline: 0; }
      .error {
        padding: 10px 12px;
        border-radius: 6px;
        background: #401b22;
        color: #ffd8df;
      }
      .success {
        padding: 10px 12px;
        border-radius: 6px;
        background: #163321;
        color: #d6ffe3;
      }
    </style>
  </head>
  <body hx-boost:inherited="true" hx-target:inherited="#main" hx-swap:inherited="innerMorph">
    <main id="main" hx-history-elt>${page.body}</main>
  </body>
</html>`;
}

export function redirect(location: string, headers = new Headers()): Response {
  headers.set("location", location);
  return new Response(null, { status: 303, headers });
}

export function htmlResponse(
  page: Page,
  htmx: HtmxRequest,
  init: ResponseInit = {},
): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "text/html; charset=utf-8");

  return new Response(renderPage(page, htmx), {
    ...init,
    headers,
  });
}

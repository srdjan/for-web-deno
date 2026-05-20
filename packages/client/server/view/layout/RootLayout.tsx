/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import { raw } from "@stoat/hsx";

const BOOTSTRAP_CSS = `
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
  .brand { margin: 0 0 20px; font-size: 28px; line-height: 1.1; font-weight: 800; }
  .muted { color: #aeb9c2; }
  .stack { display: grid; gap: 14px; }
  .actions { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
  .field { display: grid; gap: 6px; }
  .field label { color: #d8e0e6; font-size: 14px; }
  .field input {
    width: 100%; min-height: 44px; padding: 10px 12px;
    border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.18);
    background: #0d1216; color: #eef2f4;
  }
  .button {
    min-height: 42px; display: inline-flex; align-items: center; justify-content: center;
    gap: 8px; padding: 9px 14px; border: 0; border-radius: 6px;
    background: #a9d4ff; color: #07121d; font-weight: 700; text-decoration: none; cursor: pointer;
  }
  .button.secondary { background: #26313b; color: #eef2f4; }
  .button.text { background: transparent; color: #cfe5ff; padding-inline: 0; }
  .error { padding: 10px 12px; border-radius: 6px; background: #401b22; color: #ffd8df; }
  .success { padding: 10px 12px; border-radius: 6px; background: #163321; color: #d6ffe3; }

  .app-shell {
    display: grid;
    grid-template-columns: 64px 240px minmax(0, 1fr);
    height: 100vh;
    background: #0d1216;
  }
  .app-rail {
    display: flex; flex-direction: column; align-items: center; gap: 10px;
    padding: 12px 6px; background: #07101a; border-right: 1px solid rgba(255,255,255,0.05);
    overflow-y: auto;
  }
  .app-rail__item {
    display: grid; place-items: center;
    width: 44px; height: 44px; border-radius: 12px;
    background: #1a232c; color: #d8e0e6; text-decoration: none; font-weight: 700;
  }
  .app-rail__item:hover { background: #243140; }
  .app-rail__item.is-active { background: #a9d4ff; color: #07121d; }
  .app-rail__item img { width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }

  .app-sidebar {
    display: flex; flex-direction: column;
    background: #11181e; border-right: 1px solid rgba(255,255,255,0.05);
    overflow-y: auto;
  }
  .app-sidebar__header { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.05); }
  .app-sidebar__header h2 { margin: 0; font-size: 16px; font-weight: 700; }
  .app-sidebar__list { list-style: none; margin: 0; padding: 8px; flex: 1 1 auto; }
  .app-sidebar__link {
    display: flex; flex-direction: column; gap: 2px;
    padding: 8px 10px; border-radius: 6px; text-decoration: none; color: #d8e0e6;
  }
  .app-sidebar__link:hover { background: rgba(255,255,255,0.05); }
  .app-sidebar__link.is-active { background: rgba(169,212,255,0.12); color: #eef2f4; }
  .app-sidebar__name { font-weight: 600; }
  .app-sidebar__sub { font-size: 12px; color: #8ca0b3; }
  .app-sidebar__me {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 10px 12px; border-top: 1px solid rgba(255,255,255,0.05);
  }

  .app-main {
    overflow-y: auto;
    padding: 20px 24px;
  }
  .app-section header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
  .app-section h1 { margin: 0; }
  .tabs { display: flex; gap: 6px; }
  .tab {
    padding: 6px 10px; border-radius: 6px; text-decoration: none;
    color: #cfe5ff; background: rgba(255,255,255,0.04);
  }
  .tab.is-active { background: #a9d4ff; color: #07121d; }

  .settings { display: grid; grid-template-columns: 220px 1fr; gap: 18px; }
  .settings__nav { display: flex; flex-direction: column; gap: 4px; }
  .settings__tab {
    padding: 8px 10px; border-radius: 6px; text-decoration: none; color: #d8e0e6;
  }
  .settings__tab:hover { background: rgba(255,255,255,0.05); }
  .settings__tab.is-active { background: rgba(169,212,255,0.14); color: #eef2f4; font-weight: 700; }
  .settings__pane article { background: rgba(255,255,255,0.03); padding: 18px 22px; border-radius: 10px; }
  .settings__pane h2 { margin-top: 0; }

  .channel { display: grid; grid-template-rows: auto 1fr auto; height: 100%; }
  .channel__header {
    padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.05);
    background: rgba(0,0,0,0.15);
  }
  .channel__header h1 { margin: 0; font-size: 18px; }
  .channel__scroll {
    overflow-y: auto;
    padding: 8px 12px;
    display: flex; flex-direction: column-reverse;
  }
  .msg-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .msg-sentinel { padding: 8px 4px; text-align: center; font-size: 12px; }
  .msg {
    padding: 6px 10px; border-radius: 6px;
  }
  .msg:hover { background: rgba(255,255,255,0.03); }
  .msg__header {
    display: flex; gap: 8px; align-items: baseline;
    font-size: 12px; color: #8ca0b3;
  }
  .msg__author { color: #cfe5ff; font-weight: 700; }
  .msg__body { color: #eef2f4; white-space: pre-wrap; word-break: break-word; }
  .msg__edited { font-style: italic; }

  .composer {
    display: flex; gap: 8px; padding: 10px 12px;
    border-top: 1px solid rgba(255,255,255,0.05); background: rgba(0,0,0,0.2);
  }
  .composer textarea {
    flex: 1; resize: vertical; min-height: 38px; max-height: 200px;
    padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.12);
    background: #0d1216; color: #eef2f4;
  }
  .composer button { align-self: flex-end; }

  .server-channels { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  .server-channels__link {
    display: flex; gap: 8px; align-items: center;
    padding: 8px 10px; border-radius: 6px; text-decoration: none; color: #d8e0e6;
  }
  .server-channels__link:hover { background: rgba(255,255,255,0.05); }
`;

export type RootLayoutProps = {
  readonly title: string;
  readonly children: VNode;
};

export function RootLayout(props: RootLayoutProps): VNode {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, user-scalable=no"
        />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#101418" />
        <title>{props.title}</title>
        <link
          rel="shortcut icon"
          type="image/png"
          href="/assets/web/icon.ico"
        />
        <script src="/assets/htmx-4.0.0-beta3.min.js"></script>
        <script src="/assets/htmx-ext-sse.js"></script>
        <script type="module" src="/assets/app.js"></script>
        <style>{raw(BOOTSTRAP_CSS)}</style>
      </head>
      <body
        {...{
          "hx-boost:inherited": "true",
          "hx-target:inherited": "#main",
          "hx-swap:inherited": "innerMorph",
        }}
      >
        {props.children}
      </body>
    </html>
  );
}

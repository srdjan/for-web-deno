# SSR + HTMX architecture

Stoat ships a single Deno server that renders every page server-side with
hsx (typed JSX rendered to strings) and adds interactivity through HTMX 4 plus
small browser-side islands. There is no SPA bundle; the Solid client was
removed during the `feat/htmx-ssr-cutover` migration.

## Components

- `packages/client/server/` - the SSR server. Hexagonal layout:
  - `domain/` - pure types and branded ids (`UserId`, `ChannelId`, ...).
  - `capabilities/` - port interfaces (`StoatApi`, `SessionStore`, ...).
  - `application/` - use cases (`loadAppShell`, `loadChannel`,
    `listMessages`, `postMessage`, `mintVoiceToken`).
  - `infra/` - adapters (`stoatApi`, `messageCache`, `eventBridge`).
  - `http/` - router (`routes.ts`), HTMX detection, SSE helper, handlers.
  - `view/` - hsx layouts (`RootLayout`, `AppShell`, `AuthShell`), per-route
    views, and HTMX swap fragments.
- `packages/client/client/` - browser islands. `app.ts` is the base bundle
  (composer ergonomics + HTMX bootstrap). `voice.ts` is loaded only on voice
  channel pages.

## Realtime

- `GET /events` is a Server-Sent Events stream. Each authenticated user has
  one connection; the channel view declares `sse-swap="message-<channelId>"`
  on a wrapper element so HTMX only swaps events for the open channel.
- `POST /channel/:id/messages` writes through to Revolt, renders the message
  fragment as the response (HTMX appends it to `#msg-list`), and publishes
  the same fragment over the bridge so other sessions receive it via SSE.
- `POST /channel/:id/typing` forwards the typing ping upstream and publishes
  a typing event over the bridge.

## Voice

- The `VoiceRoom` view embeds `/assets/voice.js`, which lazy-loads
  `livekit-client` and connects with a token minted by
  `POST /channel/:id/voice/token`.

## Session

- `stoat_session` is the only auth cookie: AES-GCM sealed JSON containing
  the Revolt session id, token, and user id. There is no longer a bridge
  cookie for a legacy client.

## Build

- `deno task build` runs esbuild over `packages/client/client/*.ts` and
  drops the output (plus the bundled `htmx.min.js` and SSE extension)
  under `packages/client/dist/assets/`.
- `deno task dev` watches the islands and serves the SSR server on
  `http://localhost:5173`.
- `deno task serve` runs the production entry directly against an existing
  `dist/`.
- `deno task test:server` exercises the route map, HTMX dispatch, SSE
  endpoint, message POST, MFA, and session cookie crypto.

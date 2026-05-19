# SSR and HTMX migration

Stoat is moving from the Solid single-page app toward server-rendered HTML with
HTMX 4. The migration is staged so routes can move one at a time while realtime
chat stays on the legacy Solid client.

Current defaults:

- The Deno server handles migrated public auth routes and returns full pages for
  normal navigation or fragments for HTMX requests.
- Unmigrated app routes fall back to the existing built Solid shell.
- New SSR auth stores the API session in an encrypted HttpOnly `stoat_session`
  cookie.
- A short-lived `stoat_legacy_session` cookie exists only as a bridge so the old
  Solid chat client can hydrate its current localforage auth shape after an SSR
  login.
- Remove the legacy cookie bridge once channel/chat routes no longer need the
  Solid client token.

Run `deno task test:server` with the normal format, lint, typecheck, build, and
e2e checks when changing this layer.

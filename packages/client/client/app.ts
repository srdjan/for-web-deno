// Base island bundle entrypoint. Loaded on every page after htmx.
// Pulls in the HTMX bootstrap, composer ergonomics, and the SSE binding.

import "./htmx-bootstrap.ts";
import "./composer.ts";
import "./sse.ts";

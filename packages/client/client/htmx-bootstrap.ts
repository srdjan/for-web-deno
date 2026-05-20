// HTMX bootstrap island. Registers extensions and sets defaults that every
// page expects. Loaded as the first <script> after htmx itself.
//
// HTMX 4 ships several extensions as separate scripts; this bootstrap is a
// no-op for the ones HTMX bundles. The file exists as the customization
// point if/when we add more (response-targets, head-support, ...).

declare global {
  interface Window {
    htmx: {
      config: { metaCharacter: string; selfRequestsOnly: boolean };
    };
  }
}

if (typeof window !== "undefined" && window.htmx) {
  window.htmx.config.metaCharacter = "-";
  // Defense in depth: HTMX should only call our own origin.
  window.htmx.config.selfRequestsOnly = true;
}

export {};

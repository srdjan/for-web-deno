import { createSignal } from "solid-js";

const [pendingUpdate, setPendingUpdate] = createSignal<() => void>();

export { pendingUpdate };

if (
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  process.env.NODE_ENV === "production"
) {
  navigator.serviceWorker
    .register("/sw.js", { type: "module" })
    .then((registration) => {
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            setPendingUpdate(() => () => {
              installing.postMessage({ type: "SKIP_WAITING" });
              location.reload();
            });
          }
        });
      });
      const HOUR_MS = 60 * 60 * 1000;
      setInterval(() => registration.update(), HOUR_MS);
    })
    .catch((err) => {
      console.error("Service worker registration failed:", err);
    });
}

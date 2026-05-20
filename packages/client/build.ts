// Islands-only production build. The Deno SSR server renders all HTML;
// the only browser-side code is small interactivity islands.
//
// Entry points:
//   - app: htmx-bootstrap + composer (base bundle on every page).
//   - voice: LiveKit room (lazy-loaded on voice channel pages).
//
// Vendor:
//   - htmx 4 (copied as-is).
//   - HTMX SSE extension (best-effort copy).

import * as esbuild from "esbuild";
import { ensureDir } from "@std/fs";
import { resolve } from "@std/path";

import { copyHtmx, copyHtmxSseExtension, copyPublic } from "./build/utils.ts";

const __dirname = new URL(".", import.meta.url).pathname;
const isProd = Deno.args.includes("--prod");
const outdir = resolve(__dirname, "dist");

await Deno.remove(outdir, { recursive: true }).catch(() => {});
await ensureDir(outdir);
await ensureDir(resolve(outdir, "assets"));

await esbuild.build({
  entryPoints: {
    app: resolve(__dirname, "client/app.ts"),
    voice: resolve(__dirname, "client/voice.ts"),
  },
  bundle: true,
  format: "esm",
  splitting: true,
  outdir,
  publicPath: "/",
  // Entry names stay stable so the SSR layout can hardcode /assets/app.js
  // and /assets/voice.js. Chunks and assets keep hashes; esbuild rewrites
  // those references from inside the bundle.
  entryNames: "assets/[name]",
  chunkNames: "assets/chunks/[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  target: "es2022",
  sourcemap: isProd ? false : "linked",
  minify: isProd,
  loader: {
    ".svg": "file",
    ".png": "file",
    ".jpg": "file",
    ".jpeg": "file",
    ".gif": "file",
    ".webp": "file",
    ".woff": "file",
    ".woff2": "file",
    ".ttf": "file",
    ".eot": "file",
    ".css": "css",
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify(
      isProd ? "production" : "development",
    ),
  },
  logLevel: "info",
});

await Promise.all([
  copyPublic(__dirname, outdir),
  copyHtmx(outdir),
  copyHtmxSseExtension(outdir),
]);

await esbuild.stop();
console.info(`build complete: ${outdir}`);

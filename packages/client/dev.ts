// Development server: esbuild watch for islands + the SSR server.
import * as esbuild from "esbuild";
import { ensureDir } from "@std/fs";
import { resolve } from "@std/path";

import { copyHtmx, copyHtmxSseExtension, copyPublic } from "./build/utils.ts";
import { createServerHandler } from "./server/app.ts";

const __dirname = new URL(".", import.meta.url).pathname;
const port = Number(Deno.env.get("PORT") ?? 5173);
const outdir = resolve(__dirname, ".dev-dist");

await Deno.remove(outdir, { recursive: true }).catch(() => {});
await ensureDir(outdir);
await ensureDir(resolve(outdir, "assets"));
await copyPublic(__dirname, outdir);
await copyHtmx(outdir);
await copyHtmxSseExtension(outdir);

const ctx = await esbuild.context({
  entryPoints: {
    app: resolve(__dirname, "client/app.ts"),
    voice: resolve(__dirname, "client/voice.ts"),
  },
  bundle: true,
  format: "esm",
  splitting: true,
  outdir,
  publicPath: "/",
  entryNames: "assets/[name]",
  chunkNames: "assets/chunks/[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  target: "es2022",
  sourcemap: "inline",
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
  define: { "process.env.NODE_ENV": '"development"' },
  logLevel: "info",
});

await ctx.watch();
console.info(`esbuild watching; serving on http://localhost:${port}`);

Deno.serve({ port }, createServerHandler({ distDir: outdir }));

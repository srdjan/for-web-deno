// Development server: esbuild watch + Deno.serve with SPA fallback.
// Live-reload only, no HMR (drop-in for `vite dev`).
import * as esbuild from "esbuild";
import { solidPlugin } from "esbuild-plugin-solid";
import { ensureDir } from "@std/fs";
import { resolve } from "@std/path";

import { codegenPlugin } from "./build/codegen.ts";
import { solidSvgPlugin } from "./build/solid-svg.ts";
import {
  buildAliasMap,
  copyHtmx,
  copyPublic,
  rewriteEntryScript,
} from "./build/utils.ts";
import { createServerHandler } from "./server/app.ts";

const __dirname = new URL(".", import.meta.url).pathname;
const port = Number(Deno.env.get("PORT") ?? 5173);
const outdir = resolve(__dirname, ".dev-dist");

await Deno.remove(outdir, { recursive: true }).catch(() => {});
await ensureDir(outdir);
await copyPublic(__dirname, outdir);
await copyHtmx(outdir);
await writeDevHtml();

const ctx = await esbuild.context({
  entryPoints: { app: resolve(__dirname, "src/index.tsx") },
  bundle: true,
  format: "esm",
  splitting: true,
  outdir,
  publicPath: "/",
  entryNames: "[name]",
  chunkNames: "chunks/[name]-[hash]",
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
  alias: await buildAliasMap(__dirname),
  jsx: "preserve",
  plugins: [codegenPlugin(), solidSvgPlugin(), solidPlugin()],
  define: { "process.env.NODE_ENV": '"development"' },
  external: ["hast"],
  logLevel: "info",
});

await ctx.watch();
console.info(`esbuild watching; serving on http://localhost:${port}`);

Deno.serve({ port }, createServerHandler({ distDir: outdir }));

async function writeDevHtml() {
  const html = await Deno.readTextFile(resolve(__dirname, "index.html"));
  await Deno.writeTextFile(
    resolve(outdir, "index.html"),
    rewriteEntryScript(html, "/app.js"),
  );
}

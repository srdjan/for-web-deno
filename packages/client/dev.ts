// Development server: esbuild watch + Deno.serve with SPA fallback.
// Live-reload only, no HMR (drop-in for `vite dev`).
import * as esbuild from "esbuild";
import { solidPlugin } from "esbuild-plugin-solid";
import { ensureDir } from "@std/fs";
import { contentType } from "@std/media-types";
import { extname, resolve } from "@std/path";

import { codegenPlugin } from "./build/codegen.ts";
import { solidSvgPlugin } from "./build/solid-svg.ts";
import {
  buildAliasMap,
  copyPublic,
  rewriteEntryScript,
} from "./build/utils.ts";

const __dirname = new URL(".", import.meta.url).pathname;
const port = Number(Deno.env.get("PORT") ?? 5173);
const outdir = resolve(__dirname, ".dev-dist");

await Deno.remove(outdir, { recursive: true }).catch(() => {});
await ensureDir(outdir);
await copyPublic(__dirname, outdir);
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

Deno.serve({ port }, async (req) => {
  const url = new URL(req.url);
  let path = url.pathname;
  if (path === "/") path = "/index.html";

  const filePath = resolve(outdir, "." + path);
  try {
    const data = await Deno.readFile(filePath);
    const type = contentType(extname(path)) ?? "application/octet-stream";
    return new Response(data, { headers: { "content-type": type } });
  } catch (err) {
    if (!(err instanceof Deno.errors.NotFound)) throw err;
  }

  if (!extname(path)) {
    try {
      const html = await Deno.readTextFile(resolve(outdir, "index.html"));
      return new Response(html, { headers: { "content-type": "text/html" } });
    } catch {
      // fall through
    }
  }
  return new Response("Not found", { status: 404 });
});

async function writeDevHtml() {
  const html = await Deno.readTextFile(resolve(__dirname, "index.html"));
  await Deno.writeTextFile(
    resolve(outdir, "index.html"),
    rewriteEntryScript(html, "/app.js"),
  );
}

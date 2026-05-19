// Production build for the client. Replaces the Vite pipeline.
// Run via: deno task build (or deno task build:prod for /app base).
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

const __dirname = new URL(".", import.meta.url).pathname;
const base = Deno.env.get("BASE_PATH") ?? "/";
const isProd = Deno.args.includes("--prod");

const outdir = resolve(__dirname, "dist");

await Deno.remove(outdir, { recursive: true }).catch(() => {});
await ensureDir(outdir);

const result = await esbuild.build({
  entryPoints: {
    app: resolve(__dirname, "src/index.tsx"),
    sw: resolve(__dirname, "src/serviceWorker.ts"),
  },
  bundle: true,
  format: "esm",
  splitting: true,
  outdir,
  publicPath: base,
  entryNames: "[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  chunkNames: "chunks/[name]-[hash]",
  target: "es2022",
  sourcemap: true,
  minify: isProd,
  metafile: true,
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
  define: {
    "process.env.NODE_ENV": JSON.stringify(
      isProd ? "production" : "development",
    ),
  },
  external: ["hast"],
  logLevel: "info",
});

await Promise.all([
  copyPublic(__dirname, outdir),
  copyHtmx(outdir),
  writeHtml(result),
]);
await esbuild.stop();

async function writeHtml(result: esbuild.BuildResult) {
  const html = await Deno.readTextFile(resolve(__dirname, "index.html"));
  const entries = Object.entries(result.metafile!.outputs);

  const appEntry = entries.find(
    ([path, info]) =>
      info.entryPoint?.endsWith("src/index.tsx") && path.endsWith(".js"),
  );
  if (!appEntry) {
    throw new Error("app entry chunk not found in esbuild metafile");
  }
  const appPath = appEntry[0].replace(/^dist\//, "");

  // Browsers require the service worker at a stable path with a wide scope,
  // so move the hashed chunk to /sw.js.
  const swEntry = entries.find(
    ([path, info]) =>
      info.entryPoint?.endsWith("src/serviceWorker.ts") && path.endsWith(".js"),
  );
  if (swEntry) {
    await Deno.rename(
      resolve(__dirname, swEntry[0]),
      resolve(outdir, "sw.js"),
    );
  }

  await Deno.writeTextFile(
    resolve(outdir, "index.html"),
    rewriteEntryScript(html, `${base}${appPath}`),
  );
}

import { contentType } from "@std/media-types";
import { extname, join } from "@std/path";

import {
  distPath,
  envPlaceholderPattern,
  type ServerConfig,
} from "./config.ts";

const TEXT_EXTENSIONS = new Set([".js", ".html", ".css"]);

export type StaticAssets = {
  serve(req: Request): Promise<Response | undefined>;
  legacyIndex(): Promise<Response | undefined>;
};

export function createStaticAssets(config: ServerConfig): StaticAssets {
  const textCache = new Map<string, string>();

  async function loadTextWithEnv(path: string): Promise<string | null> {
    const cached = textCache.get(path);
    if (cached !== undefined) return cached;

    let raw: string;
    try {
      raw = await Deno.readTextFile(path);
    } catch (err) {
      if (err instanceof Deno.errors.NotFound) return null;
      throw err;
    }

    const out = raw.replace(
      envPlaceholderPattern,
      (_, name) =>
        config.envValues[name as keyof typeof config.envValues] ?? "",
    );
    textCache.set(path, out);
    return out;
  }

  async function serve(req: Request): Promise<Response | undefined> {
    const url = new URL(req.url);
    let path = url.pathname;
    if (path === "/index.html") path = "/index.html";

    const ext = extname(path);
    if (!ext) return undefined;

    const fullPath = join(config.distDir, path);
    if (TEXT_EXTENSIONS.has(ext)) {
      const body = await loadTextWithEnv(fullPath);
      if (body !== null) {
        return new Response(body, {
          headers: {
            "content-type": contentType(ext) ?? "application/octet-stream",
          },
        });
      }
    } else {
      try {
        const data = await Deno.readFile(fullPath);
        return new Response(data, {
          headers: {
            "content-type": contentType(ext) ?? "application/octet-stream",
          },
        });
      } catch (err) {
        if (!(err instanceof Deno.errors.NotFound)) throw err;
      }
    }

    return undefined;
  }

  async function legacyIndex(): Promise<Response | undefined> {
    const html = await loadTextWithEnv(distPath(config, "index.html"));
    if (html === null) return undefined;

    return new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  return { serve, legacyIndex };
}

// Production server, deployable to Deno Deploy. Serves dist/ with SPA fallback
// and rewrites `__VITE_*__` placeholders to env values at request time (Deno
// Deploy's filesystem is read-only, so we can't pre-rewrite).
import { contentType } from "@std/media-types";
import { extname, join } from "@std/path";

const DIST_DIR = new URL("../dist/", import.meta.url).pathname;
const port = Number(Deno.env.get("PORT") ?? 8000);

const PLACEHOLDERS = [
  "VITE_API_URL",
  "VITE_WS_URL",
  "VITE_MEDIA_URL",
  "VITE_PROXY_URL",
  "VITE_HCAPTCHA_SITEKEY",
  "VITE_CFG_ENABLE_VIDEO",
  "VITE_GIFBOX_URL",
  "VITE_RNNOISE_WORKLET_CDN_URL",
] as const;

const envValues: Record<string, string> = Object.fromEntries(
  PLACEHOLDERS.map((name) => [name, Deno.env.get(name) ?? ""]),
);
const PLACEHOLDER_RE = new RegExp(`__(${PLACEHOLDERS.join("|")})__`, "g");

const textCache = new Map<string, string>();

Deno.serve({ port, hostname: "0.0.0.0" }, async (req) => {
  const url = new URL(req.url);
  let path = url.pathname;
  if (path === "/") path = "/index.html";

  const fullPath = join(DIST_DIR, path);
  const ext = extname(path);

  if (ext === ".js" || ext === ".html" || ext === ".css") {
    const body = await loadTextWithEnv(fullPath);
    if (body !== null) {
      return new Response(body, {
        headers: {
          "content-type": contentType(ext) ?? "application/octet-stream",
        },
      });
    }
  } else if (ext) {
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

  // SPA fallback: any GET without a file extension is a client-side router path.
  if (req.method === "GET") {
    const html = await loadTextWithEnv(join(DIST_DIR, "index.html"));
    if (html !== null) {
      return new Response(html, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  }

  return new Response("Not found", { status: 404 });
});

console.info(`Stoat serving on http://0.0.0.0:${port}`);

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

  const out = raw.replace(PLACEHOLDER_RE, (_, name) => envValues[name] ?? "");
  textCache.set(path, out);
  return out;
}

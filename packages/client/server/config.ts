import { join } from "@std/path";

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

export type EnvName = typeof PLACEHOLDERS[number];

// "live" calls a real Revolt server over HTTP; "local" serves an in-memory
// fixture store so the app boots with no external backend.
export type ApiMode = "live" | "local";

export type ServerConfig = {
  distDir: string;
  apiUrl: string;
  apiMode: ApiMode;
  livekitUrl: string;
  sessionSecret: string;
  envValues: Record<EnvName, string>;
};

export const defaultDistDir = () =>
  new URL("../dist/", import.meta.url).pathname;

export function readServerConfig(
  overrides: Partial<ServerConfig> = {},
): ServerConfig {
  const envValues = Object.fromEntries(
    PLACEHOLDERS.map((name) => [name, Deno.env.get(name) ?? ""]),
  ) as Record<EnvName, string>;

  const apiUrl = overrides.apiUrl ??
    Deno.env.get("VITE_API_URL") ??
    "https://stoat.chat/api";

  const apiMode: ApiMode = overrides.apiMode ??
    (Deno.env.get("STOAT_API_MODE") === "local" ? "local" : "live");

  return {
    distDir: overrides.distDir ?? defaultDistDir(),
    apiUrl,
    apiMode,
    livekitUrl: overrides.livekitUrl ??
      Deno.env.get("LIVEKIT_URL") ??
      "wss://livekit.stoat.chat",
    sessionSecret: overrides.sessionSecret ??
      Deno.env.get("SESSION_SECRET") ??
      "development-only-session-secret-change-me",
    envValues: overrides.envValues ?? envValues,
  };
}

export function distPath(config: Pick<ServerConfig, "distDir">, path: string) {
  return join(config.distDir, path);
}

export const envPlaceholderPattern = new RegExp(
  `__(${PLACEHOLDERS.join("|")})__`,
  "g",
);

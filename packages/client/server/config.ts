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

export type ServerConfig = {
  distDir: string;
  apiUrl: string;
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

  return {
    distDir: overrides.distDir ?? defaultDistDir(),
    apiUrl,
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

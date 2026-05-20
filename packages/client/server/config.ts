export type ServerConfig = {
  distDir: string;
  sessionSecret: string;
  captchaSitekey: string;
  kvPath: string;
};

export const defaultDistDir = () =>
  new URL("../dist/", import.meta.url).pathname;

export function readServerConfig(
  overrides: Partial<ServerConfig> = {},
): ServerConfig {
  return {
    distDir: overrides.distDir ?? defaultDistDir(),
    sessionSecret: readSessionSecret(overrides.sessionSecret),
    captchaSitekey: overrides.captchaSitekey ??
      Deno.env.get("HCAPTCHA_SITEKEY") ?? "",
    // Empty -> Deno.openKv() picks its default location: a persistent local
    // database, or the managed KV database on Deno Deploy. Tests pass
    // ":memory:" for a throwaway store.
    kvPath: overrides.kvPath ?? Deno.env.get("STOAT_KV_PATH") ?? "",
  };
}

function readSessionSecret(override: string | undefined): string {
  const secret = nonBlank(override) ?? nonBlank(Deno.env.get("SESSION_SECRET"));
  if (!secret) {
    throw new Error("SESSION_SECRET must be set before starting the server.");
  }

  return secret;
}

function nonBlank(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

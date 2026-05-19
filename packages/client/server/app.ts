import { readServerConfig, type ServerConfig } from "./config.ts";
import { handleRoute } from "./http/handlers.ts";
import { createStoatApi } from "./infra/stoatApi.ts";
import { createStaticAssets } from "./static.ts";

export function createServerHandler(
  overrides: Partial<ServerConfig> = {},
): (req: Request) => Promise<Response> {
  const config = readServerConfig(overrides);
  const staticAssets = createStaticAssets(config);
  const api = createStoatApi(config.apiUrl);

  return async (req: Request): Promise<Response> => {
    const staticResponse = await staticAssets.serve(req);
    if (staticResponse) return staticResponse;

    const routed = await handleRoute({ api, config }, req);
    if (routed) return routed;

    const url = new URL(req.url);
    if (req.method === "GET" && !url.pathname.includes(".")) {
      const legacy = await staticAssets.legacyIndex();
      if (legacy) return legacy;
    }

    return new Response("Not found", { status: 404 });
  };
}

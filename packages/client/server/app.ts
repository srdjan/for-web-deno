import { readServerConfig, type ServerConfig } from "./config.ts";
import { handleRoute } from "./http/handlers.ts";
import { createInMemoryChatStore } from "./infra/chatStore.ts";
import { createEventBridge } from "./infra/eventBridge.ts";
import { demoSeed } from "./infra/fixtures.ts";
import { createLocalStoatApi } from "./infra/localStoatApi.ts";
import { createMessageCache } from "./infra/messageCache.ts";
import { createStoatApi } from "./infra/stoatApi.ts";
import { createStaticAssets } from "./static.ts";

export function createServerHandler(
  overrides: Partial<ServerConfig> = {},
): (req: Request) => Promise<Response> {
  const config = readServerConfig(overrides);
  const staticAssets = createStaticAssets(config);
  const api = config.apiMode === "local"
    ? createLocalStoatApi(createInMemoryChatStore(demoSeed))
    : createStoatApi(config.apiUrl);
  if (config.apiMode === "local") {
    console.info(
      "Stoat API mode: local (in-memory fixtures, no Revolt backend). " +
        "Sign in with ada@stoat.test / password123",
    );
  }
  const cache = createMessageCache();
  const events = createEventBridge();

  return async (req: Request): Promise<Response> => {
    const staticResponse = await staticAssets.serve(req);
    if (staticResponse) return staticResponse;

    const routed = await handleRoute({ api, config, cache, events }, req);
    if (routed) return routed;

    return new Response("Not found", { status: 404 });
  };
}

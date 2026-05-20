import { readServerConfig, type ServerConfig } from "./config.ts";
import { handleRoute } from "./http/handlers.ts";
import { createKvChatStore, seedKv } from "./infra/chatStore.ts";
import { createKvEventBridge } from "./infra/kvEventBridge.ts";
import { demoSeed } from "./infra/fixtures.ts";
import { createLocalStoatApi } from "./infra/localStoatApi.ts";
import { createMessageCache } from "./infra/messageCache.ts";
import { createStaticAssets } from "./static.ts";

export async function createServerHandler(
  overrides: Partial<ServerConfig> = {},
): Promise<(req: Request) => Promise<Response>> {
  const config = readServerConfig(overrides);
  const staticAssets = createStaticAssets(config);

  const kv = await Deno.openKv(config.kvPath || undefined);
  await seedKv(kv, demoSeed);
  const api = createLocalStoatApi(createKvChatStore(kv));

  const cache = createMessageCache();
  const events = createKvEventBridge(kv);

  return async (req: Request): Promise<Response> => {
    const staticResponse = await staticAssets.serve(req);
    if (staticResponse) return staticResponse;

    const routed = await handleRoute({ api, config, cache, events }, req);
    if (routed) return routed;

    return new Response("Not found", { status: 404 });
  };
}

/** @jsxImportSource @stoat/hsx */
import type { ServerConfig } from "../../config.ts";
import { ChannelId } from "../../domain/mod.ts";
import { mintVoiceToken } from "../../application/voiceToken.ts";
import type { StoatApi } from "../../infra/stoatApi.ts";
import { authenticate } from "./app.tsx";

export type VoiceCaps = {
  readonly api: StoatApi;
  readonly config: ServerConfig;
};

export async function handleVoiceToken(
  caps: VoiceCaps,
  req: Request,
  channelId: string,
): Promise<Response> {
  const auth = await authenticate(caps, req);
  if (auth.tag === "redirect") return auth.response;

  const result = await mintVoiceToken(
    { api: caps.api, livekitUrl: caps.config.livekitUrl },
    ChannelId(channelId),
    auth.session.token,
  );
  if (result.tag === "error") {
    return new Response(
      JSON.stringify({ error: result.error.kind }),
      { status: result.error.kind === "forbidden" ? 403 : 502 },
    );
  }
  return Response.json(result.value);
}

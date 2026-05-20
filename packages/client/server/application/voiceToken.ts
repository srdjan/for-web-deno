import type { ChannelId } from "../domain/mod.ts";
import type { StoatApi } from "../infra/stoatApi.ts";
import { mapRevoltError, type RevoltError } from "./revolt.ts";

type RevoltVoiceJoin = {
  readonly token: string;
};

export type VoiceTokenError = RevoltError;

export async function mintVoiceToken(
  caps: { api: StoatApi; livekitUrl: string },
  channelId: ChannelId,
  token: string,
): Promise<
  | { tag: "ok"; value: { token: string; url: string } }
  | { tag: "error"; error: VoiceTokenError }
> {
  const result = await caps.api.post<RevoltVoiceJoin>(
    `/channels/${channelId}/join_call`,
    {},
    token,
  );
  if (result.tag === "error") {
    return { tag: "error", error: mapRevoltError(result) };
  }
  return {
    tag: "ok",
    value: { token: result.value.token, url: caps.livekitUrl },
  };
}

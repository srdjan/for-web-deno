import type { ChannelId, Message, MessageId, UserId } from "../domain/mod.ts";
import type { StoatApi } from "../infra/stoatApi.ts";
import { idTimestamp, mapRevoltError, type RevoltError } from "./revolt.ts";

type RevoltCreatedMessage = {
  readonly _id: string;
  readonly channel: string;
  readonly author: string;
  readonly content?: string;
  readonly edited?: string;
};

export type PostMessageError =
  | { readonly kind: "validation"; readonly message: string }
  | RevoltError;

export async function postMessage(
  caps: { api: StoatApi },
  channelId: ChannelId,
  content: string,
  token: string,
): Promise<
  { tag: "ok"; value: Message } | { tag: "error"; error: PostMessageError }
> {
  if (!content.trim()) {
    return {
      tag: "error",
      error: { kind: "validation", message: "Message cannot be empty." },
    };
  }

  const result = await caps.api.post<RevoltCreatedMessage>(
    `/channels/${channelId}/messages`,
    { content, nonce: crypto.randomUUID() },
    token,
  );
  if (result.tag === "error") {
    return { tag: "error", error: mapRevoltError(result) };
  }

  return {
    tag: "ok",
    value: {
      id: result.value._id as MessageId,
      channelId: result.value.channel as ChannelId,
      authorId: result.value.author as UserId,
      content: result.value.content ?? "",
      createdAt: idTimestamp(result.value._id),
      editedAt: result.value.edited
        ? Date.parse(result.value.edited)
        : undefined,
    },
  };
}

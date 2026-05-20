import type {
  Channel,
  ChannelId,
  Message,
  MessageId,
  UserId,
} from "../domain/mod.ts";
import type { StoatApi } from "../infra/stoatApi.ts";
import type { MessageCache } from "../infra/messageCache.ts";
import {
  idTimestamp,
  mapRevoltError,
  type RevoltChannel,
  type RevoltError,
  toDomainChannel,
} from "./revolt.ts";

type RevoltMessage = {
  readonly _id: string;
  readonly channel: string;
  readonly author: string;
  readonly content?: string;
  readonly system?: unknown;
  readonly edited?: string;
};

const DEFAULT_PAGE = 50;

export type ChannelLoadError = RevoltError;

export type ChannelLoad = {
  readonly channel: Channel;
  readonly messages: readonly Message[];
};

export async function loadChannel(
  caps: { api: StoatApi; cache: MessageCache },
  channelId: ChannelId,
  token: string,
): Promise<
  { tag: "ok"; value: ChannelLoad } | {
    tag: "error";
    error: ChannelLoadError;
  }
> {
  const channelResult = await caps.api.get<RevoltChannel>(
    `/channels/${channelId}`,
    token,
  );
  if (channelResult.tag === "error") {
    return { tag: "error", error: mapRevoltError(channelResult) };
  }
  const channel = toDomainChannel(channelResult.value);

  const cached = caps.cache.read(channelId);
  if (cached) {
    return { tag: "ok", value: { channel, messages: cached } };
  }

  const messages = await fetchMessages(caps.api, channelId, token);
  if (messages.tag === "error") return messages;
  caps.cache.write(channelId, messages.value);
  return { tag: "ok", value: { channel, messages: messages.value } };
}

export async function listMessages(
  caps: { api: StoatApi },
  channelId: ChannelId,
  before: MessageId | undefined,
  token: string,
  limit = DEFAULT_PAGE,
): Promise<
  { tag: "ok"; value: readonly Message[] } | {
    tag: "error";
    error: ChannelLoadError;
  }
> {
  return fetchMessages(caps.api, channelId, token, before, limit);
}

async function fetchMessages(
  api: StoatApi,
  channelId: ChannelId,
  token: string,
  before?: MessageId,
  limit = DEFAULT_PAGE,
): Promise<
  | { tag: "ok"; value: readonly Message[] }
  | { tag: "error"; error: ChannelLoadError }
> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set("before", before);
  const result = await api.get<readonly RevoltMessage[]>(
    `/channels/${channelId}/messages?${params.toString()}`,
    token,
  );
  if (result.tag === "error") {
    return { tag: "error", error: mapRevoltError(result) };
  }

  // Revolt returns newest first; reverse for chronological top-to-bottom.
  const messages = result.value
    .filter((m) => !m.system)
    .map(toDomainMessage)
    .reverse();
  return { tag: "ok", value: messages };
}

function toDomainMessage(m: RevoltMessage): Message {
  return {
    id: m._id as MessageId,
    channelId: m.channel as ChannelId,
    authorId: m.author as UserId,
    content: m.content ?? "",
    createdAt: idTimestamp(m._id),
    editedAt: m.edited ? Date.parse(m.edited) : undefined,
  };
}

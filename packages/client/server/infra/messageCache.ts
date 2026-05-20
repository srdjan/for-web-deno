// Per-channel message cache with a short TTL. Each `postMessage` invalidates
// its channel so the next read sees the new content.

import type { ChannelId, Message } from "../domain/mod.ts";

const DEFAULT_TTL_MS = 15_000;
const MAX_ENTRIES = 200;

type Entry = {
  readonly messages: readonly Message[];
  readonly fetchedAt: number;
};

export type MessageCache = {
  read(channelId: ChannelId): readonly Message[] | undefined;
  write(channelId: ChannelId, messages: readonly Message[]): void;
  invalidate(channelId: ChannelId): void;
};

export function createMessageCache(
  options: { ttlMs?: number; maxEntries?: number; now?: () => number } = {},
): MessageCache {
  const ttl = options.ttlMs ?? DEFAULT_TTL_MS;
  const max = options.maxEntries ?? MAX_ENTRIES;
  const now = options.now ?? (() => Date.now());
  const store = new Map<ChannelId, Entry>();

  return {
    read(channelId) {
      const entry = store.get(channelId);
      if (!entry) return undefined;
      if (now() - entry.fetchedAt > ttl) {
        store.delete(channelId);
        return undefined;
      }
      store.delete(channelId);
      store.set(channelId, entry);
      return entry.messages;
    },
    write(channelId, messages) {
      store.set(channelId, { messages, fetchedAt: now() });
      while (store.size > max) {
        const oldest = store.keys().next().value;
        if (oldest === undefined) break;
        store.delete(oldest);
      }
    },
    invalidate(channelId) {
      store.delete(channelId);
    },
  };
}

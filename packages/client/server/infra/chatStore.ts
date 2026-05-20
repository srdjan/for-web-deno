// The backend data layer behind the StoatApi adapter. `createInMemoryChatStore`
// is the dev/test implementation; the port shape is storage-agnostic so a
// future `createKvChatStore(kv)` (Deno KV) drops in without touching the
// Revolt-protocol adapter that sits on top of it.

import type {
  Channel,
  ChannelId,
  Message,
  MessageId,
  Server,
  ServerId,
  User,
  UserId,
} from "../domain/mod.ts";
import { ulid } from "./ulid.ts";

export type Session = {
  readonly id: string;
  readonly token: string;
  readonly userId: UserId;
};

// A seeded user carries the credentials the store checks at login. Real
// backends would hash the password; the in-memory store compares verbatim.
export type SeedUser = User & {
  readonly email: string;
  readonly password: string;
};

export type StoatSeed = {
  readonly users: readonly SeedUser[];
  readonly servers: readonly Server[];
  readonly channels: readonly Channel[];
  readonly messages: readonly Message[];
};

export type ChatStore = {
  authenticate(email: string, password: string): Session | undefined;
  getSession(token: string): Session | undefined;
  getUser(id: UserId): User | undefined;
  getServer(id: ServerId): Server | undefined;
  getChannel(id: ChannelId): Channel | undefined;
  listMessages(
    channelId: ChannelId,
    opts: { readonly before?: MessageId; readonly limit: number },
  ): readonly Message[];
  appendMessage(
    channelId: ChannelId,
    authorId: UserId,
    content: string,
  ): Message;
};

const toUser = (u: SeedUser): User => ({
  id: u.id,
  username: u.username,
  displayName: u.displayName,
  avatarUrl: u.avatarUrl,
});

export function createInMemoryChatStore(seed: StoatSeed): ChatStore {
  const usersById = new Map<string, SeedUser>();
  const usersByEmail = new Map<string, SeedUser>();
  for (const u of seed.users) {
    usersById.set(u.id, u);
    usersByEmail.set(u.email.trim().toLowerCase(), u);
  }

  const servers = new Map<string, Server>(
    seed.servers.map((s) => [s.id, s]),
  );
  const channels = new Map<string, Channel>(
    seed.channels.map((c) => [c.id, c]),
  );

  // Per-channel message logs, kept in chronological (oldest-first) order.
  const messages = new Map<string, Message[]>();
  for (const m of seed.messages) {
    const log = messages.get(m.channelId) ?? [];
    log.push(m);
    messages.set(m.channelId, log);
  }
  for (const log of messages.values()) {
    log.sort((a, b) => a.createdAt - b.createdAt);
  }

  const sessions = new Map<string, Session>();

  return {
    authenticate(email, password) {
      const user = usersByEmail.get(email.trim().toLowerCase());
      if (!user || user.password !== password) return undefined;
      const session: Session = {
        id: ulid(),
        token: `tok_${ulid()}_${crypto.randomUUID()}`,
        userId: user.id,
      };
      sessions.set(session.token, session);
      return session;
    },

    getSession(token) {
      return sessions.get(token);
    },

    getUser(id) {
      const user = usersById.get(id);
      return user ? toUser(user) : undefined;
    },

    getServer(id) {
      return servers.get(id);
    },

    getChannel(id) {
      return channels.get(id);
    },

    listMessages(channelId, { before, limit }) {
      const log = messages.get(channelId) ?? [];
      const pool = before ? log.filter((m) => m.id < before) : log;
      // Revolt returns the newest page first; the application layer reverses.
      // slice() already returns a fresh array, so reverse it in place.
      return pool.slice(Math.max(0, pool.length - limit)).reverse();
    },

    appendMessage(channelId, authorId, content) {
      const now = Date.now();
      const message: Message = {
        id: ulid(now) as MessageId,
        channelId,
        authorId,
        content,
        createdAt: now,
      };
      const log = messages.get(channelId) ?? [];
      log.push(message);
      messages.set(channelId, log);
      return message;
    },
  };
}

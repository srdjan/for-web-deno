// The chat data layer behind the StoatApi adapter. `createKvChatStore` persists
// to Deno KV, so messages survive restarts and a multi-instance Deno Deploy
// shares one source of truth. `seedKv` writes the demo dataset on first boot.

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
// backends would hash the password; this store compares it verbatim.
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
  authenticate(email: string, password: string): Promise<Session | undefined>;
  getSession(token: string): Promise<Session | undefined>;
  getUser(id: UserId): Promise<User | undefined>;
  getServer(id: ServerId): Promise<Server | undefined>;
  getChannel(id: ChannelId): Promise<Channel | undefined>;
  listMessages(
    channelId: ChannelId,
    opts: { readonly before?: MessageId; readonly limit: number },
  ): Promise<readonly Message[]>;
  appendMessage(
    channelId: ChannelId,
    authorId: UserId,
    content: string,
  ): Promise<Message>;
  listServers(): Promise<readonly Server[]>;
  listUsers(): Promise<readonly User[]>;
  listDmChannels(): Promise<readonly Channel[]>;
};

// Sessions outlive a browser window but not forever; the session cookie
// carries the same 30-day horizon (see session.ts).
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const toUser = (u: SeedUser): User => ({
  id: u.id,
  username: u.username,
  displayName: u.displayName,
  avatarUrl: u.avatarUrl,
});

// KV key layout:
//   ["meta", "seeded"]              -> true once the demo seed is written
//   ["user", userId]                -> SeedUser
//   ["userByEmail", emailLower]     -> UserId
//   ["server", serverId]            -> Server
//   ["channel", channelId]          -> Channel
//   ["message", channelId, msgId]   -> Message  (msgId is a sortable ULID)
//   ["session", token]              -> Session  (expires after SESSION_TTL_MS)
export function createKvChatStore(kv: Deno.Kv): ChatStore {
  return {
    async authenticate(email, password) {
      const emailKey = email.trim().toLowerCase();
      const idEntry = await kv.get<UserId>(["userByEmail", emailKey]);
      if (!idEntry.value) return undefined;
      const user = (await kv.get<SeedUser>(["user", idEntry.value])).value;
      if (!user || user.password !== password) return undefined;
      const session: Session = {
        id: ulid(),
        token: `tok_${ulid()}_${crypto.randomUUID()}`,
        userId: user.id,
      };
      await kv.set(["session", session.token], session, {
        expireIn: SESSION_TTL_MS,
      });
      return session;
    },

    async getSession(token) {
      return (await kv.get<Session>(["session", token])).value ?? undefined;
    },

    async getUser(id) {
      const user = (await kv.get<SeedUser>(["user", id])).value;
      return user ? toUser(user) : undefined;
    },

    async getServer(id) {
      return (await kv.get<Server>(["server", id])).value ?? undefined;
    },

    async getChannel(id) {
      return (await kv.get<Channel>(["channel", id])).value ?? undefined;
    },

    async listMessages(channelId, { before, limit }) {
      // ULID message ids sort lexicographically, so a KV range walk yields
      // chronological order; `reverse` returns the newest page first (the
      // shape the application layer expects) and `end` excludes everything
      // from `before` onward.
      const selector: Deno.KvListSelector = before
        ? {
          prefix: ["message", channelId],
          end: ["message", channelId, before],
        }
        : { prefix: ["message", channelId] };
      const page: Message[] = [];
      for await (
        const entry of kv.list<Message>(selector, { reverse: true, limit })
      ) {
        page.push(entry.value);
      }
      return page;
    },

    async appendMessage(channelId, authorId, content) {
      const now = Date.now();
      const message: Message = {
        id: ulid(now) as MessageId,
        channelId,
        authorId,
        content,
        createdAt: now,
      };
      await kv.set(["message", channelId, message.id], message);
      return message;
    },

    async listServers() {
      const servers: Server[] = [];
      for await (const entry of kv.list<Server>({ prefix: ["server"] })) {
        servers.push(entry.value);
      }
      return servers;
    },

    async listUsers() {
      const users: User[] = [];
      for await (const entry of kv.list<SeedUser>({ prefix: ["user"] })) {
        users.push(toUser(entry.value));
      }
      return users;
    },

    async listDmChannels() {
      const dms: Channel[] = [];
      for await (const entry of kv.list<Channel>({ prefix: ["channel"] })) {
        if (entry.value.kind === "dm") dms.push(entry.value);
      }
      return dms;
    },
  };
}

// Writes the demo dataset once. The atomic check on ["meta","seeded"] keeps
// concurrent boots (multiple Deno Deploy instances) safe: the first commit
// wins, the rest no-op.
export async function seedKv(kv: Deno.Kv, seed: StoatSeed): Promise<void> {
  if ((await kv.get(["meta", "seeded"])).value) return;

  const tx = kv.atomic().check({ key: ["meta", "seeded"], versionstamp: null });
  for (const user of seed.users) {
    tx.set(["user", user.id], user);
    tx.set(["userByEmail", user.email.trim().toLowerCase()], user.id);
  }
  for (const server of seed.servers) tx.set(["server", server.id], server);
  for (const channel of seed.channels) tx.set(["channel", channel.id], channel);
  for (const message of seed.messages) {
    tx.set(["message", message.channelId, message.id], message);
  }
  tx.set(["meta", "seeded"], true);
  await tx.commit();
}

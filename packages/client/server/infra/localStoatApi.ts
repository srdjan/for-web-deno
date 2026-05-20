// Revolt-protocol adapter over a ChatStore. Implements the StoatApi port by
// translating the ~14 endpoints the SSR app actually calls into store reads
// and writes - so the app boots with no live Revolt backend.
//
// This translation layer is storage-agnostic: swapping the in-memory store for
// a persistent one (e.g. Deno KV) does not touch this file.

import type { Channel, Message } from "../domain/mod.ts";
import { ChannelId, MessageId, ServerId } from "../domain/mod.ts";
import type { ChatStore, Session } from "./chatStore.ts";
import type { ApiResult, StoatApi } from "./stoatApi.ts";

const ok = <T>(value: unknown): ApiResult<T> => ({
  tag: "ok",
  value: value as T,
});

const fail = (status: number, message: string): ApiResult<never> => ({
  tag: "error",
  status,
  message,
});

// Revolt channel_type for a domain kind (inverse of revoltChannelKind).
const CHANNEL_TYPE: Record<Channel["kind"], string> = {
  text: "TextChannel",
  voice: "VoiceChannel",
  group: "Group",
  dm: "DirectMessage",
};

const channelJson = (c: Channel) => ({
  _id: c.id,
  name: c.name,
  channel_type: CHANNEL_TYPE[c.kind],
  ...(c.serverId ? { server: c.serverId } : {}),
});

const messageJson = (m: Message) => ({
  _id: m.id,
  channel: m.channelId,
  author: m.authorId,
  content: m.content,
});

function parsePath(path: string): {
  segments: readonly string[];
  query: URLSearchParams;
} {
  const url = new URL(path, "http://local");
  return {
    segments: url.pathname.split("/").filter(Boolean),
    query: url.searchParams,
  };
}

const matches = (segments: readonly string[], pattern: readonly string[]) =>
  segments.length === pattern.length &&
  pattern.every((p, i) => p === "*" || p === segments[i]);

const asRecord = (body: unknown): Record<string, unknown> =>
  body && typeof body === "object" ? body as Record<string, unknown> : {};

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

export function createLocalStoatApi(store: ChatStore): StoatApi {
  // Resolves the caller's session from its token, or returns a 401 ApiResult
  // the handler can return as-is.
  const requireSession = (token?: string): Session | ApiResult<never> =>
    (token ? store.getSession(token) : undefined) ??
      fail(401, "Not authenticated.");

  const get = async <T>(
    path: string,
    token?: string,
  ): Promise<ApiResult<T>> => {
    const { segments, query } = parsePath(path);

    if (matches(segments, ["users", "@me"])) {
      const session = requireSession(token);
      if ("tag" in session) return session;
      const user = store.getUser(session.userId);
      if (!user) return fail(404, "User not found.");
      return ok<T>({
        _id: user.id,
        username: user.username,
        display_name: user.displayName,
      });
    }

    if (matches(segments, ["servers", "*"])) {
      const server = store.getServer(ServerId(segments[1]));
      if (!server) return fail(404, "Server not found.");
      return ok<T>({
        _id: server.id,
        name: server.name,
        channels: [...server.channels],
      });
    }

    if (matches(segments, ["channels", "*"])) {
      const channel = store.getChannel(ChannelId(segments[1]));
      if (!channel) return fail(404, "Channel not found.");
      return ok<T>(channelJson(channel));
    }

    if (matches(segments, ["channels", "*", "messages"])) {
      const channelId = ChannelId(segments[1]);
      if (!store.getChannel(channelId)) {
        return fail(404, "Channel not found.");
      }
      const limit = Number(query.get("limit")) || 50;
      const before = query.get("before");
      const page = store.listMessages(channelId, {
        before: before ? MessageId(before) : undefined,
        limit,
      });
      return ok<T>(page.map(messageJson));
    }

    return fail(404, `No local route for GET ${path}`);
  };

  const post = async <T>(
    path: string,
    body: unknown,
    token?: string,
  ): Promise<ApiResult<T>> => {
    const { segments } = parsePath(path);

    if (matches(segments, ["auth", "session", "login"])) {
      const creds = asRecord(body);
      const session = store.authenticate(
        asString(creds.email),
        asString(creds.password),
      );
      if (!session) return fail(401, "Invalid email or password.");
      return ok<T>({
        _id: session.id,
        token: session.token,
        user_id: session.userId,
      });
    }

    // Account lifecycle endpoints succeed without modelling the full flow;
    // the SSR views only need the POST to resolve. Modelling sign-up, reset,
    // and verification is future work toward a real backend.
    if (
      matches(segments, ["auth", "account", "create"]) ||
      matches(segments, ["auth", "account", "reverify"]) ||
      matches(segments, ["auth", "account", "reset_password"]) ||
      matches(segments, ["auth", "account", "verify", "*"])
    ) {
      return ok<T>({});
    }

    if (matches(segments, ["channels", "*", "messages"])) {
      const session = requireSession(token);
      if ("tag" in session) return session;
      const channelId = ChannelId(segments[1]);
      if (!store.getChannel(channelId)) {
        return fail(404, "Channel not found.");
      }
      const content = asString(asRecord(body).content);
      const message = store.appendMessage(channelId, session.userId, content);
      return ok<T>(messageJson(message));
    }

    if (matches(segments, ["channels", "*", "typing"])) {
      const session = requireSession(token);
      if ("tag" in session) return session;
      return ok<T>(undefined);
    }

    if (matches(segments, ["channels", "*", "join_call"])) {
      const session = requireSession(token);
      if ("tag" in session) return session;
      // The HTTP handshake succeeds; the LiveKit media connection itself
      // cannot be faked, so voice stays a live-only feature.
      return ok<T>({ token: "local-voice-token" });
    }

    return fail(404, `No local route for POST ${path}`);
  };

  const patch = async <T>(path: string): Promise<ApiResult<T>> => {
    const { segments } = parsePath(path);
    if (matches(segments, ["auth", "account", "reset_password"])) {
      return ok<T>({});
    }
    return fail(404, `No local route for PATCH ${path}`);
  };

  const put = async <T>(path: string): Promise<ApiResult<T>> => {
    const { segments } = parsePath(path);
    if (matches(segments, ["auth", "account", "delete"])) {
      return ok<T>({});
    }
    return fail(404, `No local route for PUT ${path}`);
  };

  return { get, post, patch, put };
}

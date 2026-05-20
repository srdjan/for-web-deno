/** @jsxImportSource @stoat/hsx */
import { render } from "@stoat/hsx";
import type { ServerConfig } from "../../config.ts";
import { ChannelId, UserId } from "../../domain/mod.ts";
import { postMessage } from "../../application/postMessage.ts";
import type { EventBridge } from "../../infra/eventBridge.ts";
import type { MessageCache } from "../../infra/messageCache.ts";
import type { StoatApi } from "../../infra/stoatApi.ts";
import { MessageRow } from "../../view/fragments/MessageRow.tsx";
import { sseResponse } from "../sse.ts";
import { authenticate } from "./app.tsx";

export type EventsCaps = {
  readonly api: StoatApi;
  readonly config: ServerConfig;
  readonly cache: MessageCache;
  readonly events: EventBridge;
};

export async function handleEventStream(
  caps: EventsCaps,
  req: Request,
): Promise<Response> {
  const auth = await authenticate(caps, req);
  if (auth.tag === "redirect") return auth.response;
  const userId = UserId(auth.session.userId);
  const scopedChannel = new URL(req.url).searchParams.get("channel");
  if (!scopedChannel) {
    return new Response("Missing channel scope.", { status: 400 });
  }

  const access = await caps.api.get<unknown>(
    `/channels/${scopedChannel}`,
    auth.session.token,
  );
  if (access.tag === "error") {
    return upstreamAccessResponse(access);
  }

  return sseResponse((sse) => {
    sse.comment("connected");
    const unsubscribe = caps.events.subscribe(userId, (event) => {
      if (event.channelId !== scopedChannel) return;
      switch (event.kind) {
        case "message":
          if (event.originSessionId === auth.session.id) return;
          sse.send({
            event: `message-${event.channelId}`,
            data: event.html,
          });
          return;
        case "messageDelete":
          sse.send({
            event: `delete-${event.channelId}`,
            data: event.messageId,
          });
          return;
        case "typing":
          sse.send({
            event: `typing-${event.channelId}`,
            data: String(event.userId),
          });
          return;
      }
    });
    return unsubscribe;
  });
}

export async function handlePostMessage(
  caps: EventsCaps,
  req: Request,
  channelId: string,
): Promise<Response> {
  const auth = await authenticate(caps, req);
  if (auth.tag === "redirect") return auth.response;

  const data = await req.formData();
  const content = String(data.get("content") ?? "");
  const result = await postMessage(
    caps,
    ChannelId(channelId),
    content,
    auth.session.token,
  );

  if (result.tag === "error") {
    const status = result.error.kind === "validation" ? 422 : 500;
    return new Response(
      result.error.kind === "validation"
        ? (result.error.message)
        : "Failed to send.",
      { status },
    );
  }

  caps.cache.invalidate(ChannelId(channelId));

  const fragment = render(<MessageRow message={result.value} />);

  // Broadcast the message to other connected sessions; the sender's HTMX
  // POST already gets the fragment as the response body, so they will not
  // dedupe their own send through SSE.
  caps.events.publish({
    kind: "message",
    channelId: ChannelId(channelId),
    html: fragment,
    originSessionId: auth.session.id,
  });

  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(fragment, { status: 201, headers });
}

export async function handleTyping(
  caps: EventsCaps,
  req: Request,
  channelId: string,
): Promise<Response> {
  const auth = await authenticate(caps, req);
  if (auth.tag === "redirect") return auth.response;

  const result = await caps.api.post<unknown>(
    `/channels/${channelId}/typing`,
    {},
    auth.session.token,
  );
  if (result.tag === "error") {
    return upstreamAccessResponse(result);
  }

  caps.events.publish({
    kind: "typing",
    channelId: ChannelId(channelId),
    userId: UserId(auth.session.userId),
    originSessionId: auth.session.id,
  });

  return new Response(null, { status: 204 });
}

function upstreamAccessResponse(
  result: { readonly status: number; readonly message: string },
): Response {
  if (result.status === 401 || result.status === 403) {
    return new Response("Forbidden", { status: 403 });
  }
  if (result.status === 404) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(result.message || "Upstream request failed", {
    status: 502,
  });
}

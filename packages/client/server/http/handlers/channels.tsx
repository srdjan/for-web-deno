/** @jsxImportSource @stoat/hsx */
import { render } from "@stoat/hsx";
import { ChannelId, MessageId, ServerId } from "../../domain/mod.ts";
import { listMessages, loadChannel } from "../../application/loadChannel.ts";
import { loadServer } from "../../application/loadServer.ts";
import type { MessageCache } from "../../infra/messageCache.ts";
import type { StoatApi } from "../../infra/stoatApi.ts";
import { ChannelNotFound, ChannelView } from "../../view/app/ChannelView.tsx";
import { ServerNotFound, ServerView } from "../../view/app/ServerView.tsx";
import { VoiceRoom } from "../../view/app/VoiceRoom.tsx";
import { MessagePage } from "../../view/fragments/MessageRow.tsx";
import { htmlResponse } from "../../view/html.tsx";
import {
  buildShellView,
  openContext,
  type ShellCaps,
  shellView,
} from "./shell.tsx";
import type { RevoltError } from "../../application/revolt.ts";

export type ChannelCaps = ShellCaps & {
  readonly api: StoatApi;
  readonly cache: MessageCache;
};

const errorStatus = (error: RevoltError) =>
  error.kind === "not_found" ? 404 : 200;

export async function handleServerHome(
  caps: ChannelCaps,
  req: Request,
  serverId: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;
  const context = ctx.context;

  const result = await loadServer(
    caps,
    ServerId(serverId),
    context.session.token,
  );
  if (result.tag === "error") {
    const view = buildShellView(
      { servers: [], dms: [] },
      "Server",
      <ServerNotFound reason={result.error.kind} />,
      { sidebarTitle: "Server", sidebar: [] },
    );
    return htmlResponse(view, context.htmx, {
      status: errorStatus(result.error),
      headers: context.headers,
    });
  }

  const overview = result.value;
  const view = await shellView(
    context,
    overview.server.name,
    <ServerView server={overview.server} channels={overview.channels} />,
    {
      activeServerId: overview.server.id,
      sidebarTitle: overview.server.name,
      sidebar: overview.channels.map((c) => ({
        id: c.id,
        name: c.name || "(unnamed)",
        href: `/server/${overview.server.id}/channel/${c.id}`,
      })),
    },
  );
  return htmlResponse(view, context.htmx, { headers: context.headers });
}

export async function handleServerChannel(
  caps: ChannelCaps,
  req: Request,
  serverId: string,
  channelId: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;
  const context = ctx.context;

  const [server, channel] = await Promise.all([
    loadServer(caps, ServerId(serverId), context.session.token),
    loadChannel(caps, ChannelId(channelId), context.session.token),
  ]);

  if (channel.tag === "error") {
    const view = buildShellView(
      { servers: [], dms: [] },
      "Channel",
      <ChannelNotFound reason={channel.error.kind} />,
      { sidebarTitle: "Channel", sidebar: [] },
    );
    return htmlResponse(view, context.htmx, {
      status: errorStatus(channel.error),
      headers: context.headers,
    });
  }

  const channels = server.tag === "ok" ? server.value.channels : [];
  const view = await shellView(
    context,
    `#${channel.value.channel.name}`,
    channel.value.channel.kind === "voice"
      ? <VoiceRoom channel={channel.value.channel} />
      : (
        <ChannelView
          channel={channel.value.channel}
          messages={channel.value.messages}
        />
      ),
    {
      activeServerId: serverId,
      sidebarTitle: server.tag === "ok" ? server.value.server.name : "Channels",
      sidebar: channels.map((c) => ({
        id: c.id,
        name: c.name || "(unnamed)",
        href: `/server/${serverId}/channel/${c.id}`,
        active: c.id === channelId,
      })),
    },
  );
  return htmlResponse(view, context.htmx, { headers: context.headers });
}

export async function handleChannel(
  caps: ChannelCaps,
  req: Request,
  channelId: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;
  const context = ctx.context;

  const channel = await loadChannel(
    caps,
    ChannelId(channelId),
    context.session.token,
  );
  if (channel.tag === "error") {
    const view = buildShellView(
      { servers: [], dms: [] },
      "Channel",
      <ChannelNotFound reason={channel.error.kind} />,
      { sidebarTitle: "Channel", sidebar: [] },
    );
    return htmlResponse(view, context.htmx, {
      status: errorStatus(channel.error),
      headers: context.headers,
    });
  }

  const view = await shellView(
    context,
    channel.value.channel.name || "Direct Message",
    channel.value.channel.kind === "voice"
      ? <VoiceRoom channel={channel.value.channel} />
      : (
        <ChannelView
          channel={channel.value.channel}
          messages={channel.value.messages}
        />
      ),
    { sidebarTitle: "Direct Messages", sidebar: [] },
  );
  return htmlResponse(view, context.htmx, { headers: context.headers });
}

export async function handleChannelMessages(
  caps: ChannelCaps,
  req: Request,
  channelId: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const url = new URL(req.url);
  const before = url.searchParams.get("before");
  const result = await listMessages(
    caps,
    ChannelId(channelId),
    before ? MessageId(before) : undefined,
    ctx.context.session.token,
  );
  if (result.tag === "error") {
    return new Response("Failed to load messages", { status: 500 });
  }

  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(
    render(<MessagePage messages={result.value} channelId={channelId} />),
    { headers },
  );
}

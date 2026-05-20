/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import type { Channel, Message } from "../../domain/mod.ts";
import { MessageList } from "../fragments/MessageRow.tsx";

export function ChannelView(
  { channel, messages }: {
    channel: Channel;
    messages: readonly Message[];
  },
): VNode {
  return (
    <section
      className="channel"
      hx-ext="sse"
      sse-connect={`/events?channel=${channel.id}`}
      {...{ "sse-swap": `message-${channel.id}` }}
      hx-target="#msg-list"
      hx-swap="beforeend"
    >
      <header className="channel__header">
        <h1>{channel.kind === "voice" ? "🔊 " : "# "}{channel.name}</h1>
        <div
          id={`typing-${channel.id}`}
          className="typing"
          aria-live="polite"
          {...{ "sse-swap": `typing-${channel.id}` }}
        >
        </div>
      </header>
      <div className="channel__scroll">
        <MessageList messages={messages} channelId={channel.id} />
      </div>
      <form
        className="composer"
        hx-post={`/channel/${channel.id}/messages`}
        hx-target="#msg-list"
        hx-swap="beforeend"
        hx-on--htmx-after-request="this.reset()"
      >
        <textarea
          name="content"
          required
          rows={2}
          placeholder={`Message ${channel.name}`}
          autocomplete="off"
          hx-post={`/channel/${channel.id}/typing`}
          hx-trigger="keyup changed delay:1s"
          hx-swap="none"
        >
        </textarea>
        <button type="submit" className="button">Send</button>
      </form>
    </section>
  );
}

export function ChannelNotFound(
  { reason }: { reason: "not_found" | "forbidden" | "upstream" },
): VNode {
  const message = reason === "not_found"
    ? "Channel not found."
    : reason === "forbidden"
    ? "You do not have access to this channel."
    : "The upstream service is unavailable.";
  return (
    <section className="app-section">
      <h1>Channel</h1>
      <p className="error">{message}</p>
    </section>
  );
}

/** @jsxImportSource @stoat/hsx */
import { raw, type VNode } from "@stoat/hsx";
import { render as renderGfm } from "@deno/gfm";
import type { Message } from "../../domain/mod.ts";

export function MessageRow({ message }: { message: Message }): VNode {
  const ts = new Date(message.createdAt).toISOString();
  return (
    <article
      className="msg"
      id={`msg-${message.id}`}
      data-author={message.authorId}
    >
      <header className="msg__header">
        <span className="msg__author">{message.authorId}</span>
        <time className="msg__time" datetime={ts} title={ts}>
          {formatTime(message.createdAt)}
        </time>
        {message.editedAt
          ? <span className="msg__edited" title="edited">(edited)</span>
          : null}
      </header>
      <div className="msg__body markdown-body">
        {raw(renderGfm(message.content, { allowIframes: false }))}
      </div>
    </article>
  );
}

export function MessageList(
  { messages, channelId }: {
    messages: readonly Message[];
    channelId: string;
  },
): VNode {
  const oldest = messages[0];
  return (
    <ol className="msg-list" id="msg-list" aria-live="polite">
      {oldest
        ? (
          <li
            id="msg-scroll-sentinel"
            className="msg-sentinel"
            hx-get={`/channel/${channelId}/messages?before=${oldest.id}`}
            hx-trigger="revealed"
            hx-swap="outerHTML"
            hx-target="this"
          >
            <span className="muted">Loading older messages...</span>
          </li>
        )
        : null}
      {messages.map((m) => (
        <li key={m.id}>
          <MessageRow message={m} />
        </li>
      ))}
    </ol>
  );
}

export function MessagePage(
  { messages, channelId }: {
    messages: readonly Message[];
    channelId: string;
  },
): VNode {
  if (messages.length === 0) {
    return (
      <span className="muted" id="msg-scroll-sentinel-empty">
        No older messages.
      </span>
    );
  }
  const oldest = messages[0];
  return (
    <>
      <li
        id="msg-scroll-sentinel"
        className="msg-sentinel"
        hx-get={`/channel/${channelId}/messages?before=${oldest.id}`}
        hx-trigger="revealed"
        hx-swap="outerHTML"
        hx-target="this"
      >
        <span className="muted">Loading older messages...</span>
      </li>
      {messages.map((m) => (
        <li key={m.id}>
          <MessageRow message={m} />
        </li>
      ))}
    </>
  );
}

function formatTime(ms: number): string {
  if (!ms) return "";
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

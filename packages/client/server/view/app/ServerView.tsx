/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import type { Channel, Server } from "../../domain/mod.ts";

export function ServerView(
  { server, channels }: {
    server: Server;
    channels: readonly Channel[];
  },
): VNode {
  return (
    <section className="app-section">
      <header>
        <h1>{server.name}</h1>
      </header>
      {channels.length === 0
        ? <p className="muted">This server has no channels you can read.</p>
        : (
          <ul className="server-channels">
            {channels.map((c) => (
              <li>
                <a
                  className="server-channels__link"
                  href={`/server/${server.id}/channel/${c.id}`}
                >
                  <span aria-hidden="true">
                    {c.kind === "voice" ? "🔊" : "#"}
                  </span>
                  <span>{c.name || "(unnamed)"}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

export function ServerNotFound(
  { reason }: { reason: "not_found" | "forbidden" | "upstream" },
): VNode {
  const message = reason === "not_found"
    ? "Server not found."
    : reason === "forbidden"
    ? "You do not have access to this server."
    : "The upstream service is unavailable.";
  return (
    <section className="app-section">
      <h1>Server</h1>
      <p className="error">{message}</p>
    </section>
  );
}

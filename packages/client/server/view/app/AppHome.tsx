/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import type { DirectoryEntry } from "../../application/directory.ts";

export function AppHome(): VNode {
  return (
    <section className="app-home">
      <h1>Stoat</h1>
      <p>
        Pick a server from the rail or open a direct message to get started.
      </p>
    </section>
  );
}

export function FriendsView(
  { users }: { users: readonly DirectoryEntry[] },
): VNode {
  return (
    <section className="app-section">
      <header>
        <h1>Friends</h1>
      </header>
      {users.length === 0
        ? <p className="muted">No one else is here yet.</p>
        : (
          <ul className="member-list">
            {users.map((u) => <li className="member-list__item">{u.name}</li>)}
          </ul>
        )}
    </section>
  );
}

export function DiscoverView(
  { servers }: { servers: readonly DirectoryEntry[] },
): VNode {
  return (
    <section className="app-section">
      <header>
        <h1>Discover</h1>
      </header>
      {servers.length === 0
        ? <p className="muted">No servers to discover yet.</p>
        : (
          <ul className="server-list">
            {servers.map((s) => (
              <li>
                <a className="server-list__link" href={`/server/${s.id}`}>
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

export function InviteView(
  { code, invite }: { code: string; invite?: DirectoryEntry },
): VNode {
  return (
    <section className="app-section">
      <h1>Invite</h1>
      {invite
        ? (
          <p>
            You have been invited to <strong>{invite.name}</strong>.{" "}
            <a href={`/server/${invite.id}`}>Open the server</a>
          </p>
        )
        : (
          <p className="muted">
            Invite code <code>{code}</code> is not valid.
          </p>
        )}
    </section>
  );
}

export function BotInviteView({ code }: { code: string }): VNode {
  return (
    <section className="app-section">
      <h1>Add bot</h1>
      <p>
        Code: <code>{code}</code>
      </p>
    </section>
  );
}

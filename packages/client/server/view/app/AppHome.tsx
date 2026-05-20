/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";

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

export function FriendsView(): VNode {
  return (
    <section className="app-section">
      <header>
        <h1>Friends</h1>
      </header>
      <p
        hx-get="/friends/list"
        hx-trigger="load, every 30s"
        hx-swap="outerHTML"
      >
        Loading friends...
      </p>
    </section>
  );
}

export function DiscoverView({ section }: { section?: string }): VNode {
  return (
    <section className="app-section">
      <header>
        <h1>Discover</h1>
        <nav className="tabs">
          <a className={tabClass(section, undefined)} href="/discover">
            Servers
          </a>
          <a
            className={tabClass(section, "bots")}
            href="/discover/bots"
          >
            Bots
          </a>
          <a
            className={tabClass(section, "themes")}
            href="/discover/themes"
          >
            Themes
          </a>
        </nav>
      </header>
      <p className="muted">
        Browse community servers, bots, and themes.
      </p>
    </section>
  );
}

export function InviteView({ code }: { code: string }): VNode {
  return (
    <section className="app-section">
      <h1>Invite</h1>
      <p>
        Code: <code>{code}</code>
      </p>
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

function tabClass(
  active: string | undefined,
  value: string | undefined,
): string {
  return "tab" + (active === value ? " is-active" : "");
}

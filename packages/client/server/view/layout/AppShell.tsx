/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";

export type AppShellRailItem = {
  readonly id: string;
  readonly name: string;
  readonly iconUrl?: string;
  readonly href: string;
  readonly active?: boolean;
};

export type AppShellSidebarItem = {
  readonly id: string;
  readonly name: string;
  readonly href: string;
  readonly active?: boolean;
  readonly subtitle?: string;
};

export type AppShellProps = {
  readonly currentUser?: { readonly username: string };
  readonly rail?: readonly AppShellRailItem[];
  readonly sidebarTitle?: string;
  readonly sidebar?: readonly AppShellSidebarItem[];
  readonly children: VNode;
};

export function AppShell(props: AppShellProps): VNode {
  return (
    <div className="app-shell">
      <nav className="app-rail" aria-label="Servers">
        <a
          className={"app-rail__item" +
            (props.rail?.every((r) => !r.active) ? " is-active" : "")}
          href="/app"
          aria-label="Home"
          title="Home"
        >
          <span aria-hidden="true">H</span>
        </a>
        {props.rail?.map((item) => (
          <a
            className={"app-rail__item" + (item.active ? " is-active" : "")}
            href={item.href}
            aria-label={item.name}
            title={item.name}
          >
            {item.iconUrl
              ? <img src={item.iconUrl} alt="" />
              : <span aria-hidden="true">{initials(item.name)}</span>}
          </a>
        ))}
      </nav>

      <aside
        className="app-sidebar"
        aria-label={props.sidebarTitle ?? "Channels"}
      >
        <header className="app-sidebar__header">
          <h2>{props.sidebarTitle ?? "Stoat"}</h2>
        </header>
        <ul className="app-sidebar__list">
          {props.sidebar?.map((item) => (
            <li>
              <a
                className={"app-sidebar__link" +
                  (item.active ? " is-active" : "")}
                href={item.href}
              >
                <span className="app-sidebar__name">{item.name}</span>
                {item.subtitle
                  ? <span className="app-sidebar__sub">{item.subtitle}</span>
                  : null}
              </a>
            </li>
          ))}
        </ul>
        {props.currentUser
          ? (
            <footer className="app-sidebar__me">
              <span>{props.currentUser.username}</span>
              <form method="post" action="/logout">
                <button type="submit" className="button text">Logout</button>
              </form>
            </footer>
          )
          : null}
      </aside>

      <main id="main" className="app-main" hx-history-elt>
        {props.children}
      </main>
    </div>
  );
}

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase();
}

/** @jsxImportSource @stoat/hsx */
import { render, type VNode } from "@stoat/hsx";
import {
  AppHome,
  BotInviteView,
  DiscoverView,
  FriendsView,
  InviteView,
} from "../../view/app/AppHome.tsx";
import {
  isSettingsSection,
  SettingsPane,
  SettingsView,
} from "../../view/app/SettingsView.tsx";
import {
  type AppShellData,
  loadAppShell,
} from "../../application/loadAppShell.ts";
import { loadInvite, loadUsers } from "../../application/directory.ts";
import { htmlResponse } from "../../view/html.tsx";
import {
  buildShellView,
  type Context,
  openContext,
  type ShellCaps,
  type SidebarItem,
} from "./shell.tsx";

export { authenticate, type ShellCaps as AppCaps } from "./shell.tsx";

type Active = "home" | "friends" | "discover" | "settings";

const SIDEBAR_TITLE: Record<Active, string> = {
  home: "Direct Messages",
  friends: "Friends",
  discover: "Discover",
  settings: "Settings",
};

// Wraps an already-loaded shell + body in the AppShell document and an HTTP
// response. Callers load `AppShellData` once and reuse it for the rail.
function appPage(
  ctx: Context,
  data: AppShellData,
  active: Active,
  title: string,
  body: VNode,
  sidebar: readonly SidebarItem[] = [],
): Response {
  const view = buildShellView(data, title, body, {
    sidebarTitle: SIDEBAR_TITLE[active],
    sidebar,
  });
  return htmlResponse(view, ctx.htmx, { headers: ctx.headers });
}

export async function handleAppHome(
  caps: ShellCaps,
  req: Request,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const data = await loadAppShell(caps, ctx.context.session.token);
  const sidebar: readonly SidebarItem[] = data.dms.map((dm) => ({
    id: dm.id,
    name: dm.name || "Direct message",
    href: `/channel/${dm.id}`,
  }));
  return appPage(ctx.context, data, "home", "Stoat", <AppHome />, sidebar);
}

export async function handleFriends(
  caps: ShellCaps,
  req: Request,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const token = ctx.context.session.token;
  const [data, users] = await Promise.all([
    loadAppShell(caps, token),
    loadUsers(caps, token),
  ]);
  return appPage(
    ctx.context,
    data,
    "friends",
    "Friends",
    <FriendsView users={users} />,
  );
}

export async function handleDiscover(
  caps: ShellCaps,
  req: Request,
  _section?: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  // loadAppShell already lists every server for the rail; Discover reuses it.
  const data = await loadAppShell(caps, ctx.context.session.token);
  return appPage(
    ctx.context,
    data,
    "discover",
    "Discover",
    <DiscoverView servers={data.servers} />,
  );
}

export async function handleInvite(
  caps: ShellCaps,
  req: Request,
  code: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const token = ctx.context.session.token;
  const [data, invite] = await Promise.all([
    loadAppShell(caps, token),
    loadInvite(caps, code, token),
  ]);
  return appPage(
    ctx.context,
    data,
    "home",
    "Invite",
    <InviteView code={code} invite={invite} />,
  );
}

export async function handleBotInvite(
  caps: ShellCaps,
  req: Request,
  code: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const data = await loadAppShell(caps, ctx.context.session.token);
  return appPage(
    ctx.context,
    data,
    "home",
    "Add bot",
    <BotInviteView code={code} />,
  );
}

export async function handleSettings(
  caps: ShellCaps,
  req: Request,
  section?: string,
): Promise<Response> {
  const ctx = await openContext(caps, req);
  if (ctx.tag === "redirect") return ctx.response;

  const sectionId = isSettingsSection(section) ? section : "account";
  if (ctx.context.htmx.isHtmx && ctx.context.htmx.target === "settings-pane") {
    const headers = new Headers(ctx.context.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(render(<SettingsPane section={sectionId} />), {
      headers,
    });
  }

  const data = await loadAppShell(caps, ctx.context.session.token);
  return appPage(
    ctx.context,
    data,
    "settings",
    "Settings",
    <SettingsView section={sectionId} />,
  );
}

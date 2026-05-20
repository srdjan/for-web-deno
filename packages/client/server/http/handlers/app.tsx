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
import { htmlResponse } from "../../view/html.tsx";
import {
  type Context,
  openContext,
  type ShellCaps,
  shellView,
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

export async function handleAppHome(
  caps: ShellCaps,
  req: Request,
): Promise<Response> {
  return renderApp(caps, req, "Stoat", <AppHome />, "home");
}

export async function handleFriends(
  caps: ShellCaps,
  req: Request,
): Promise<Response> {
  return renderApp(caps, req, "Friends", <FriendsView />, "friends");
}

export async function handleDiscover(
  caps: ShellCaps,
  req: Request,
  section?: string,
): Promise<Response> {
  return renderApp(
    caps,
    req,
    "Discover",
    <DiscoverView section={section} />,
    "discover",
  );
}

export async function handleInvite(
  caps: ShellCaps,
  req: Request,
  code: string,
): Promise<Response> {
  return renderApp(caps, req, "Invite", <InviteView code={code} />, "home");
}

export async function handleBotInvite(
  caps: ShellCaps,
  req: Request,
  code: string,
): Promise<Response> {
  return renderApp(
    caps,
    req,
    "Add bot",
    <BotInviteView code={code} />,
    "home",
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
  return renderApp(
    caps,
    req,
    "Settings",
    <SettingsView section={sectionId} />,
    "settings",
    ctx,
  );
}

async function renderApp(
  caps: ShellCaps,
  req: Request,
  title: string,
  body: VNode,
  active: Active,
  prepared?: { tag: "context"; context: Context },
): Promise<Response> {
  const opened = prepared ?? await openContext(caps, req);
  if (opened.tag === "redirect") return opened.response;
  const ctx = opened.context;
  const sidebar: readonly SidebarItem[] = [];
  const view = await shellView(ctx, title, body, {
    sidebarTitle: SIDEBAR_TITLE[active],
    sidebar,
  });
  return htmlResponse(view, ctx.htmx, { headers: ctx.headers });
}

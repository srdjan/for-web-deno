/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import type { ServerConfig } from "../../config.ts";
import type { StoatApi } from "../../infra/stoatApi.ts";
import { readSessionCookie, type SessionCookie } from "../../session.ts";
import {
  type AppShellData,
  loadAppShell,
} from "../../application/loadAppShell.ts";
import { AppShell } from "../../view/layout/AppShell.tsx";
import { redirect, type View } from "../../view/html.tsx";
import { getHtmxRequest, type HtmxRequest, varyHtmx } from "../htmx.ts";

export type ShellCaps = {
  readonly api: StoatApi;
  readonly config: ServerConfig;
};

export type Context = {
  readonly caps: ShellCaps;
  readonly req: Request;
  readonly session: SessionCookie;
  readonly htmx: HtmxRequest;
  readonly headers: Headers;
};

export async function authenticate(
  caps: ShellCaps,
  req: Request,
): Promise<
  | { tag: "session"; session: SessionCookie }
  | { tag: "redirect"; response: Response }
> {
  const session = await readSessionCookie(req, caps.config.sessionSecret);
  if (!session) {
    return { tag: "redirect", response: redirect("/login", varyHtmx()) };
  }
  return { tag: "session", session };
}

export async function openContext(
  caps: ShellCaps,
  req: Request,
): Promise<
  | { tag: "context"; context: Context }
  | { tag: "redirect"; response: Response }
> {
  const auth = await authenticate(caps, req);
  if (auth.tag === "redirect") return auth;
  return {
    tag: "context",
    context: {
      caps,
      req,
      session: auth.session,
      htmx: getHtmxRequest(req),
      headers: varyHtmx(),
    },
  };
}

export type SidebarItem = {
  readonly id: string;
  readonly name: string;
  readonly href: string;
  readonly active?: boolean;
  readonly subtitle?: string;
};

export type ShellPosition = {
  readonly activeServerId?: string;
  readonly sidebarTitle: string;
  readonly sidebar: readonly SidebarItem[];
};

// Builds the full-document view for any authenticated app route. The body
// is the inner #main content (also returned verbatim for HTMX swaps); the
// AppShell document wraps it with the rail + sidebar + the inner #main.
export function buildShellView(
  data: AppShellData,
  title: string,
  body: VNode,
  position: ShellPosition,
): View {
  return {
    title,
    body,
    document: (
      <AppShell
        currentUser={data.currentUser}
        rail={data.servers.map((s) => ({
          id: s.id,
          name: s.name,
          iconUrl: s.iconUrl,
          href: `/server/${s.id}`,
          active: s.id === position.activeServerId,
        }))}
        sidebarTitle={position.sidebarTitle}
        sidebar={position.sidebar}
      >
        {body}
      </AppShell>
    ),
  };
}

export async function shellView(
  ctx: Context,
  title: string,
  body: VNode,
  position: ShellPosition,
): Promise<View> {
  const data = await loadAppShell(ctx.caps, ctx.session.token);
  return buildShellView(data, title, body, position);
}

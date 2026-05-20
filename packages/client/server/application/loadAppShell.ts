import type { StoatApi } from "../infra/stoatApi.ts";

export type AppShellData = {
  readonly currentUser?: { readonly username: string };
  readonly servers: readonly {
    readonly id: string;
    readonly name: string;
    readonly iconUrl?: string;
  }[];
  readonly dms: readonly {
    readonly id: string;
    readonly name: string;
  }[];
};

type RevoltUserMe = {
  readonly _id?: string;
  readonly username?: string;
  readonly display_name?: string;
};

export async function loadAppShell(
  caps: { api: StoatApi },
  token: string,
): Promise<AppShellData> {
  // Fail-soft: the shell still renders if /users/@me errors. Server and DM
  // lists stay empty until those endpoints are wired through Revolt.
  const me = await caps.api.get<RevoltUserMe>("/users/@me", token);
  const username = me.tag === "ok"
    ? (me.value.display_name ?? me.value.username ?? "you")
    : "you";

  return {
    currentUser: { username },
    servers: [],
    dms: [],
  };
}

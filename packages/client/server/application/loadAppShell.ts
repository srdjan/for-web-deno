import type { StoatApi } from "../infra/stoatApi.ts";
import type { RevoltUser } from "./revolt.ts";
import { loadDms, loadServers } from "./directory.ts";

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

export async function loadAppShell(
  caps: { api: StoatApi },
  token: string,
): Promise<AppShellData> {
  // Fail-soft: the shell still renders if any of these error - the helpers
  // already collapse errors to empty results.
  const [me, servers, dms] = await Promise.all([
    caps.api.get<RevoltUser>("/users/@me", token),
    loadServers(caps, token),
    loadDms(caps, token),
  ]);
  const username = me.tag === "ok"
    ? (me.value.display_name ?? me.value.username ?? "you")
    : "you";

  return { currentUser: { username }, servers, dms };
}

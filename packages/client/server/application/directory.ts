// Read-only directory lookups for the Discover, Friends, and invite pages.
// Every call is fail-soft: an error returns an empty result so the page still
// renders.

import type { StoatApi } from "../infra/stoatApi.ts";
import {
  type RevoltChannel,
  type RevoltUser,
  toDomainChannel,
} from "./revolt.ts";

export type DirectoryEntry = {
  readonly id: string;
  readonly name: string;
};

type RevoltServerSummary = {
  readonly _id: string;
  readonly name: string;
};

type RevoltInvite = {
  readonly server?: { readonly _id: string; readonly name: string };
};

async function loadList<R>(
  caps: { api: StoatApi },
  path: string,
  token: string,
  toEntry: (raw: R) => DirectoryEntry,
): Promise<readonly DirectoryEntry[]> {
  const result = await caps.api.get<readonly R[]>(path, token);
  return result.tag === "error" ? [] : result.value.map(toEntry);
}

export const loadServers = (caps: { api: StoatApi }, token: string) =>
  loadList<RevoltServerSummary>(
    caps,
    "/servers",
    token,
    (s) => ({ id: s._id, name: s.name }),
  );

export const loadUsers = (caps: { api: StoatApi }, token: string) =>
  loadList<RevoltUser>(
    caps,
    "/users",
    token,
    (u) => ({ id: u._id, name: u.display_name ?? u.username ?? u._id }),
  );

export const loadDms = (caps: { api: StoatApi }, token: string) =>
  loadList<RevoltChannel>(caps, "/users/dms", token, (c) => {
    const channel = toDomainChannel(c);
    return { id: channel.id, name: channel.name };
  });

export async function loadInvite(
  caps: { api: StoatApi },
  code: string,
  token: string,
): Promise<DirectoryEntry | undefined> {
  const result = await caps.api.get<RevoltInvite>(
    `/invites/${encodeURIComponent(code)}`,
    token,
  );
  if (result.tag === "error" || !result.value.server) return undefined;
  return { id: result.value.server._id, name: result.value.server.name };
}

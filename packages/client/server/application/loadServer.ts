import type { Channel, Server, ServerId } from "../domain/mod.ts";
import type { StoatApi } from "../infra/stoatApi.ts";
import {
  mapRevoltError,
  type RevoltChannel,
  type RevoltError,
  toDomainChannel,
} from "./revolt.ts";

type RevoltServer = {
  readonly _id: string;
  readonly name: string;
  readonly icon?: { readonly _id?: string };
  readonly channels?: readonly string[];
};

export type ServerOverview = {
  readonly server: Server;
  readonly channels: readonly Channel[];
};

export type ServerLoadError = RevoltError;

export async function loadServer(
  caps: { api: StoatApi },
  serverId: ServerId,
  token: string,
): Promise<
  | { tag: "ok"; value: ServerOverview }
  | { tag: "error"; error: ServerLoadError }
> {
  const result = await caps.api.get<RevoltServer>(
    `/servers/${serverId}`,
    token,
  );
  if (result.tag === "error") {
    return { tag: "error", error: mapRevoltError(result) };
  }

  const channelResults = await Promise.all(
    (result.value.channels ?? []).map((id) =>
      caps.api.get<RevoltChannel>(`/channels/${id}`, token)
    ),
  );
  const channels = channelResults
    .filter((r): r is Extract<typeof r, { tag: "ok" }> => r.tag === "ok")
    .map((r) => toDomainChannel(r.value, serverId));

  return {
    tag: "ok",
    value: {
      server: {
        id: serverId,
        name: result.value.name,
        channels: channels.map((c) => c.id),
      },
      channels,
    },
  };
}

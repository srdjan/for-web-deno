import type { Channel, ChannelId, ServerId } from "../domain/mod.ts";

// Shared error shape and HTTP-status mapping for every Revolt-backed use case.
// Centralized so the `not_found | forbidden | upstream` discriminator does not
// drift across loadServer/loadChannel/postMessage/voiceToken.
export type RevoltError =
  | { readonly kind: "not_found" }
  | { readonly kind: "forbidden" }
  | { readonly kind: "upstream"; readonly message: string };

export function mapRevoltError(
  result: { status: number; message: string },
): RevoltError {
  if (result.status === 404) return { kind: "not_found" };
  if (result.status === 401 || result.status === 403) {
    return { kind: "forbidden" };
  }
  return { kind: "upstream", message: result.message };
}

// Revolt channel_type discriminator. Used by both loadChannel (single-channel
// fetch) and loadServer (when walking a server's channel list) so a
// group/DM channel cannot be silently coerced to "text".
export function revoltChannelKind(channelType?: string): Channel["kind"] {
  switch (channelType) {
    case "VoiceChannel":
      return "voice";
    case "Group":
      return "group";
    case "DirectMessage":
      return "dm";
    default:
      return "text";
  }
}

export type RevoltChannel = {
  readonly _id: string;
  readonly name?: string;
  readonly channel_type?: string;
  readonly server?: string;
};

export function toDomainChannel(
  c: RevoltChannel,
  serverId?: ServerId,
): Channel {
  const resolvedServerId = serverId ??
    (c.server ? (c.server as ServerId) : undefined);
  return {
    id: c._id as ChannelId,
    name: c.name ?? "",
    serverId: resolvedServerId,
    kind: revoltChannelKind(c.channel_type),
  };
}

// Revolt message ids are ULIDs whose first 10 base32 (Crockford) characters
// encode the 48-bit timestamp. Decoding here saves us a separate API field.
export function idTimestamp(id: string): number {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let ms = 0;
  for (let i = 0; i < 10 && i < id.length; i++) {
    const idx = alphabet.indexOf(id[i].toUpperCase());
    if (idx < 0) return 0;
    ms = ms * 32 + idx;
  }
  return ms;
}

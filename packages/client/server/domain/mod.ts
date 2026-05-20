// Pure domain types. Zero I/O. Used by application/ use cases and view/ templates.
// Branded ID types prevent mixing channel/server/message identifiers at compile time.

export type ChannelId = string & { readonly __brand: "ChannelId" };
export type ServerId = string & { readonly __brand: "ServerId" };
export type MessageId = string & { readonly __brand: "MessageId" };
export type UserId = string & { readonly __brand: "UserId" };

export const ChannelId = (s: string): ChannelId => s as ChannelId;
export const ServerId = (s: string): ServerId => s as ServerId;
export const MessageId = (s: string): MessageId => s as MessageId;
export const UserId = (s: string): UserId => s as UserId;

export type User = {
  readonly id: UserId;
  readonly username: string;
  readonly displayName?: string;
  readonly avatarUrl?: string;
};

export type Channel = {
  readonly id: ChannelId;
  readonly name: string;
  readonly serverId?: ServerId;
  readonly kind: "text" | "voice" | "dm" | "group";
};

export type Server = {
  readonly id: ServerId;
  readonly name: string;
  readonly iconUrl?: string;
  readonly channels: readonly ChannelId[];
};

export type Message = {
  readonly id: MessageId;
  readonly channelId: ChannelId;
  readonly authorId: UserId;
  readonly content: string;
  readonly createdAt: number;
  readonly editedAt?: number;
};

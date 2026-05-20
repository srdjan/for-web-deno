export type Route =
  | { tag: "home" }
  | { tag: "loginHome" }
  | { tag: "loginAuth" }
  | { tag: "loginCreate"; code?: string }
  | { tag: "loginReset" }
  | { tag: "loginConfirmReset"; token: string }
  | { tag: "loginResend" }
  | { tag: "loginCheck" }
  | { tag: "loginVerify"; token: string }
  | { tag: "loginDelete"; token: string }
  | { tag: "loginMfa" }
  | { tag: "logout" }
  | { tag: "app" }
  | { tag: "friends" }
  | { tag: "discover"; section?: string }
  | { tag: "settings"; section?: string }
  | { tag: "invite"; code: string }
  | { tag: "bot"; code: string }
  | { tag: "serverHome"; serverId: string }
  | { tag: "serverChannel"; serverId: string; channelId: string }
  | { tag: "channel"; channelId: string }
  | { tag: "channelMessages"; channelId: string }
  | { tag: "channelTyping"; channelId: string }
  | { tag: "channelVoiceToken"; channelId: string }
  | { tag: "events" }
  | { tag: "unmigrated" };

export function parseRoute(url: URL): Route {
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts.length === 0) return { tag: "home" };

  switch (parts[0]) {
    case "logout":
      return { tag: "logout" };
    case "login":
      return parseLogin(parts);
    case "app":
      return { tag: "app" };
    case "friends":
      return { tag: "friends" };
    case "discover":
      return { tag: "discover", section: parts[1] };
    case "settings":
      return { tag: "settings", section: parts[1] };
    case "invite":
      return parts[1]
        ? { tag: "invite", code: parts[1] }
        : { tag: "unmigrated" };
    case "bot":
      return parts[1] ? { tag: "bot", code: parts[1] } : { tag: "unmigrated" };
    case "server":
      return parseServer(parts);
    case "channel":
      return parseChannel(parts);
    case "events":
      return { tag: "events" };
    default:
      return { tag: "unmigrated" };
  }
}

function parseServer(parts: readonly string[]): Route {
  const serverId = parts[1];
  if (!serverId) return { tag: "unmigrated" };
  if (parts[2] === "channel" && parts[3]) {
    return { tag: "serverChannel", serverId, channelId: parts[3] };
  }
  return { tag: "serverHome", serverId };
}

function parseChannel(parts: readonly string[]): Route {
  const channelId = parts[1];
  if (!channelId) return { tag: "unmigrated" };
  switch (parts[2]) {
    case "messages":
      return { tag: "channelMessages", channelId };
    case "typing":
      return { tag: "channelTyping", channelId };
    case "voice":
      if (parts[3] === "token") {
        return { tag: "channelVoiceToken", channelId };
      }
      return { tag: "unmigrated" };
    default:
      return { tag: "channel", channelId };
  }
}

function parseLogin(parts: readonly string[]): Route {
  if (parts.length === 1) return { tag: "loginHome" };

  switch (parts[1]) {
    case "auth":
      return { tag: "loginAuth" };
    case "create":
      return { tag: "loginCreate", code: parts[2] };
    case "mfa":
      return { tag: "loginMfa" };
    case "reset":
      return parts[2]
        ? { tag: "loginConfirmReset", token: parts[2] }
        : { tag: "loginReset" };
    case "resend":
      return { tag: "loginResend" };
    case "check":
      return { tag: "loginCheck" };
    case "verify":
      return parts[2]
        ? { tag: "loginVerify", token: parts[2] }
        : { tag: "loginHome" };
    case "delete":
      return parts[2]
        ? { tag: "loginDelete", token: parts[2] }
        : { tag: "loginHome" };
    default:
      return { tag: "loginHome" };
  }
}

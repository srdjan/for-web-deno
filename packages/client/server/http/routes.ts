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
  | { tag: "logout" }
  | { tag: "unmigrated" };

export function parseRoute(url: URL): Route {
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts.length === 0) return { tag: "home" };
  if (parts[0] !== "login") {
    if (parts[0] === "logout") return { tag: "logout" };
    return { tag: "unmigrated" };
  }

  if (parts.length === 1) return { tag: "loginHome" };

  switch (parts[1]) {
    case "auth":
      return { tag: "loginAuth" };
    case "create":
      return { tag: "loginCreate", code: parts[2] };
    case "reset":
      return parts[2]
        ? { tag: "loginConfirmReset", token: parts[2] }
        : { tag: "loginReset" };
    case "resend":
      return { tag: "loginResend" };
    case "check":
      return { tag: "loginCheck" };
    case "verify":
      return parts[2] ? { tag: "loginVerify", token: parts[2] } : {
        tag: "loginHome",
      };
    case "delete":
      return parts[2] ? { tag: "loginDelete", token: parts[2] } : {
        tag: "loginHome",
      };
    default:
      return { tag: "loginHome" };
  }
}

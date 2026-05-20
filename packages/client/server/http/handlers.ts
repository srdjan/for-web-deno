import type { ServerConfig } from "../config.ts";
import type { EventBridge } from "../infra/eventBridge.ts";
import type { MessageCache } from "../infra/messageCache.ts";
import type { StoatApi } from "../infra/stoatApi.ts";
import {
  clearSessionCookies,
  makeSessionCookies,
  readSessionCookie,
} from "../session.ts";
import {
  authHomeView,
  checkEmailView,
  confirmResetPasswordView,
  createAccountView,
  loginFormView,
  mfaChallengeView,
  resendVerificationView,
  resetPasswordView,
  simpleAuthMessageView,
} from "../view/auth/views.tsx";
import { htmlResponse, redirect, type View } from "../view/html.tsx";
import {
  handleAppHome,
  handleBotInvite,
  handleDiscover,
  handleFriends,
  handleInvite,
  handleSettings,
} from "./handlers/app.tsx";
import {
  handleChannel,
  handleChannelMessages,
  handleServerChannel,
  handleServerHome,
} from "./handlers/channels.tsx";
import {
  handleEventStream,
  handlePostMessage,
  handleTyping,
} from "./handlers/events.tsx";
import { handleVoiceToken } from "./handlers/voice.tsx";
import { getHtmxRequest, varyHtmx } from "./htmx.ts";
import { parseRoute } from "./routes.ts";

type LoginSuccess = {
  _id: string;
  token: string;
  user_id: string;
  result?: never;
};

type LoginMfa = {
  result: "MFA";
  ticket: string;
  allowed_methods: unknown[];
};

type LoginDisabled = {
  result: "Disabled";
};

type LoginResponse = LoginSuccess | LoginMfa | LoginDisabled;

export type HandlerCaps = {
  api: StoatApi;
  config: ServerConfig;
  cache: MessageCache;
  events: EventBridge;
};

export async function handleRoute(
  caps: HandlerCaps,
  req: Request,
): Promise<Response | undefined> {
  const url = new URL(req.url);
  const route = parseRoute(url);
  if (route.tag === "unmigrated") return undefined;

  const htmx = getHtmxRequest(req);
  const headers = varyHtmx();

  if (route.tag === "logout") {
    const logoutHeaders = new Headers({ location: "/login" });
    clearSessionCookies().forEach((cookie) =>
      logoutHeaders.append("set-cookie", cookie)
    );
    return new Response(null, { status: 303, headers: logoutHeaders });
  }

  if (route.tag === "home") {
    const session = await readSessionCookie(req, caps.config.sessionSecret);
    return redirect(session ? "/app" : "/login");
  }

  if (req.method === "GET") {
    switch (route.tag) {
      case "app":
        return handleAppHome(caps, req);
      case "friends":
        return handleFriends(caps, req);
      case "discover":
        return handleDiscover(caps, req, route.section);
      case "settings":
        return handleSettings(caps, req, route.section);
      case "invite":
        return handleInvite(caps, req, route.code);
      case "bot":
        return handleBotInvite(caps, req, route.code);
      case "serverHome":
        return handleServerHome(caps, req, route.serverId);
      case "serverChannel":
        return handleServerChannel(
          caps,
          req,
          route.serverId,
          route.channelId,
        );
      case "channel":
        return handleChannel(caps, req, route.channelId);
      case "channelMessages":
        return handleChannelMessages(caps, req, route.channelId);
      case "events":
        return handleEventStream(caps, req);
      case "loginHome":
        return htmlResponse(authHomeView(), htmx, { headers });
      case "loginAuth":
        return htmlResponse(loginFormView(), htmx, { headers });
      case "loginCreate":
        return htmlResponse(
          createAccountView({
            code: route.code,
            captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
          }),
          htmx,
          { headers },
        );
      case "loginReset":
        return htmlResponse(
          resetPasswordView({
            captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
          }),
          htmx,
          { headers },
        );
      case "loginConfirmReset":
        return htmlResponse(confirmResetPasswordView(route.token), htmx, {
          headers,
        });
      case "loginResend":
        return htmlResponse(
          resendVerificationView({
            captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
          }),
          htmx,
          { headers },
        );
      case "loginCheck":
        return htmlResponse(checkEmailView(), htmx, { headers });
      case "loginVerify":
        return handleVerify(caps, route.token, htmx, headers);
      case "loginDelete":
        return handleDeleteAccount(caps, route.token, htmx, headers);
    }
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  switch (route.tag) {
    case "channelMessages":
      return handlePostMessage(caps, req, route.channelId);
    case "channelTyping":
      return handleTyping(caps, req, route.channelId);
    case "channelVoiceToken":
      return handleVoiceToken(caps, req, route.channelId);
    case "loginAuth":
      return handleLogin(caps, req, htmx, headers);
    case "loginMfa":
      return handleMfa(caps, req, htmx, headers);
    case "loginCreate":
      return handleCreate(caps, req, htmx, headers, route.code);
    case "loginReset":
      return handleSimpleAuthPost(
        caps,
        req,
        htmx,
        headers,
        "/auth/account/reset_password",
        "Reset email sent",
        "If this email exists, Stoat will send password reset instructions.",
        (view) =>
          resetPasswordView({
            ...view,
            captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
          }),
      );
    case "loginConfirmReset":
      return handleConfirmReset(caps, req, htmx, headers, route.token);
    case "loginResend":
      return handleSimpleAuthPost(
        caps,
        req,
        htmx,
        headers,
        "/auth/account/reverify",
        "Verification email sent",
        "If this email exists, Stoat will send a new verification message.",
        (view) =>
          resendVerificationView({
            ...view,
            captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
          }),
      );
    default:
      return new Response("Method not allowed", { status: 405 });
  }
}

async function handleVerify(
  caps: HandlerCaps,
  token: string,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
): Promise<Response> {
  const result = await caps.api.post<{ ticket?: { token: string } }>(
    `/auth/account/verify/${token}`,
    {},
  );

  if (result.tag === "error") {
    return htmlResponse(
      simpleAuthMessageView(
        "Failed to verify",
        result.message,
        "error",
      ),
      htmx,
      { status: 422, headers },
    );
  }

  return htmlResponse(
    simpleAuthMessageView(
      "Account verified",
      result.value.ticket
        ? "Your account has been verified. Use the legacy client to continue with the issued MFA ticket."
        : "Your account has been verified.",
    ),
    htmx,
    { headers },
  );
}

async function handleDeleteAccount(
  caps: HandlerCaps,
  token: string,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
): Promise<Response> {
  const result = await caps.api.put<unknown>("/auth/account/delete", { token });

  if (result.tag === "error") {
    return htmlResponse(
      simpleAuthMessageView("Delete account", result.message, "error"),
      htmx,
      { status: 422, headers },
    );
  }

  return htmlResponse(
    simpleAuthMessageView(
      "Delete account",
      "Account has been queued for deletion.",
    ),
    htmx,
    { headers },
  );
}

async function handleMfa(
  caps: HandlerCaps,
  req: Request,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
): Promise<Response> {
  const data = await req.formData();
  const ticket = String(data.get("ticket") ?? "");
  const code = String(data.get("code") ?? "").trim();

  if (!ticket) {
    return new Response("Missing ticket", { status: 400 });
  }
  if (!code) {
    return htmlResponse(
      mfaChallengeView(ticket, { error: "Code is required." }),
      htmx,
      { status: 422, headers },
    );
  }

  // Revolt accepts either a 6-digit TOTP code or an 8-character recovery code.
  // We forward both shapes; let upstream validate.
  const isRecovery = code.length > 6;
  const body = isRecovery
    ? { mfa_ticket: ticket, mfa_response: { recovery_code: code } }
    : { mfa_ticket: ticket, mfa_response: { totp_code: code } };

  const result = await caps.api.post<LoginSuccess | LoginDisabled>(
    "/auth/session/login",
    { ...body, friendly_name: "Stoat for Web (SSR)" },
  );

  if (result.tag === "error") {
    return htmlResponse(
      mfaChallengeView(ticket, { error: result.message }),
      htmx,
      { status: 422, headers },
    );
  }
  if ("result" in result.value && result.value.result === "Disabled") {
    return htmlResponse(
      mfaChallengeView(ticket, { error: "This account is disabled." }),
      htmx,
      { status: 422, headers },
    );
  }

  const success = result.value as LoginSuccess;
  const sessionCookies = await makeSessionCookies(
    {
      id: success._id,
      token: success.token,
      userId: success.user_id,
    },
    caps.config.sessionSecret,
    new URL(req.url).protocol === "https:",
  );
  sessionCookies.forEach((cookie) => headers.append("set-cookie", cookie));

  if (htmx.isHtmx) {
    headers.set("HX-Redirect", "/app");
    return new Response(null, { status: 204, headers });
  }
  headers.set("location", "/app");
  return new Response(null, { status: 303, headers });
}

async function handleLogin(
  caps: HandlerCaps,
  req: Request,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
): Promise<Response> {
  const data = await req.formData();
  const email = String(data.get("email") ?? "");
  const password = String(data.get("password") ?? "");

  if (!email || !password) {
    return htmlResponse(
      loginFormView({
        email,
        error: "Email and password are required.",
      }),
      htmx,
      { status: 422, headers },
    );
  }

  const result = await caps.api.post<LoginResponse>("/auth/session/login", {
    email,
    password,
    friendly_name: "Stoat for Web (SSR)",
  });

  if (result.tag === "error") {
    return htmlResponse(
      loginFormView({
        email,
        error: result.message,
      }),
      htmx,
      { status: 422, headers },
    );
  }

  if ("result" in result.value && result.value.result === "MFA") {
    return htmlResponse(
      mfaChallengeView(result.value.ticket),
      htmx,
      { headers },
    );
  }

  if ("result" in result.value && result.value.result === "Disabled") {
    return htmlResponse(
      loginFormView({
        email,
        error: "This account is disabled.",
      }),
      htmx,
      { status: 422, headers },
    );
  }

  const sessionCookies = await makeSessionCookies(
    {
      id: result.value._id,
      token: result.value.token,
      userId: result.value.user_id,
    },
    caps.config.sessionSecret,
    new URL(req.url).protocol === "https:",
  );
  sessionCookies.forEach((cookie) => headers.append("set-cookie", cookie));

  if (htmx.isHtmx) {
    headers.set("HX-Redirect", "/app");
    return new Response(null, { status: 204, headers });
  }

  headers.set("location", "/app");
  return new Response(null, { status: 303, headers });
}

async function handleCreate(
  caps: HandlerCaps,
  req: Request,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
  routeCode?: string,
): Promise<Response> {
  const data = await req.formData();
  const email = String(data.get("email") ?? "");
  const password = String(data.get("new-password") ?? "");
  const invite = String(data.get("invite") ?? routeCode ?? "");
  const captcha = getCaptcha(data);

  if (!email || !password) {
    return htmlResponse(
      createAccountView({
        email,
        code: invite,
        captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
        error: "Email and password are required.",
      }),
      htmx,
      { status: 422, headers },
    );
  }

  const result = await caps.api.post<unknown>("/auth/account/create", {
    email,
    password,
    ...(captcha ? { captcha } : {}),
    ...(invite ? { invite } : {}),
  });

  if (result.tag === "error") {
    return htmlResponse(
      createAccountView({
        email,
        code: invite,
        captchaSitekey: caps.config.envValues.VITE_HCAPTCHA_SITEKEY,
        error: result.message,
      }),
      htmx,
      { status: 422, headers },
    );
  }

  return htmlResponse(
    checkEmailView({
      email,
    }),
    htmx,
    { headers },
  );
}

async function handleConfirmReset(
  caps: HandlerCaps,
  req: Request,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
  token: string,
): Promise<Response> {
  const data = await req.formData();
  const password = String(data.get("new-password") ?? "");
  const removeSessions = data.get("log-out") === "on";

  if (!password) {
    return htmlResponse(
      confirmResetPasswordView(token, {
        error: "New password is required.",
      }),
      htmx,
      { status: 422, headers },
    );
  }

  const result = await caps.api.patch<unknown>("/auth/account/reset_password", {
    password,
    token,
    remove_sessions: removeSessions,
  });

  if (result.tag === "error") {
    return htmlResponse(
      confirmResetPasswordView(token, {
        error: result.message,
      }),
      htmx,
      { status: 422, headers },
    );
  }

  return htmlResponse(
    simpleAuthMessageView("Password reset", "Your password has been reset."),
    htmx,
    { headers },
  );
}

async function handleSimpleAuthPost(
  caps: HandlerCaps,
  req: Request,
  htmx: ReturnType<typeof getHtmxRequest>,
  headers: Headers,
  path: string,
  successTitle: string,
  successBody: string,
  retryView: (
    view: { email?: string; error?: string },
  ) => View,
): Promise<Response> {
  const data = await req.formData();
  const email = String(data.get("email") ?? "");
  const captcha = getCaptcha(data);
  if (!email) {
    return htmlResponse(
      retryView({
        email,
        error: "Email is required.",
      }),
      htmx,
      { status: 422, headers },
    );
  }

  const result = await caps.api.post<unknown>(path, {
    email,
    ...(captcha ? { captcha } : {}),
  });
  if (result.tag === "error") {
    return htmlResponse(
      retryView({
        email,
        error: result.message,
      }),
      htmx,
      { status: 422, headers },
    );
  }

  return htmlResponse(simpleAuthMessageView(successTitle, successBody), htmx, {
    headers,
  });
}

function getCaptcha(data: FormData): string {
  return String(data.get("captcha") ?? data.get("h-captcha-response") ?? "");
}

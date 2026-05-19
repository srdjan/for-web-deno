import type { ServerConfig } from "../config.ts";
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
  resendVerificationView,
  resetPasswordView,
  simpleAuthMessageView,
} from "../view/auth.ts";
import { htmlResponse, redirect } from "../view/html.ts";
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
    return session ? redirect("/app") : undefined;
  }

  if (req.method === "GET") {
    switch (route.tag) {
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
    case "loginAuth":
      return handleLogin(caps, req, htmx, headers);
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
      loginFormView({
        email,
        error:
          "MFA is not migrated to SSR yet. Use the legacy client for MFA accounts.",
      }),
      htmx,
      { status: 422, headers },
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
  ) => { title: string; body: string },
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

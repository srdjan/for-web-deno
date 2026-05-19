import { escapeHtml, type Page } from "./html.ts";

export type AuthView = {
  error?: string;
  email?: string;
  code?: string;
  captchaSitekey?: string;
};

export function authHomeView(view: AuthView = {}): Page {
  return authPage(
    "Stoat",
    `
    <section class="stack">
      <h1 class="brand">Stoat</h1>
      <p class="muted">Find your community, connect with the world.</p>
      ${message(view)}
      <div class="stack">
        <a class="button" href="/login/auth">Log In</a>
        <a class="button secondary" href="/login/create">Sign Up</a>
      </div>
    </section>
  `,
  );
}

export function loginFormView(view: AuthView = {}): Page {
  return authPage(
    "Sign into Stoat",
    `
    <form class="stack" method="post" action="/login/auth" hx-post="/login/auth" hx-status:422="swap:innerHTML target:#main">
      <h1 class="brand">Welcome!</h1>
      <p class="muted">Sign into Stoat</p>
      ${message(view)}
      ${field("email", "Email", "email", view.email ?? "", "email")}
      ${field("password", "Password", "password", "", "current-password")}
      <div class="actions">
        <a class="button text" href="/login">Back</a>
        <button class="button" type="submit">Login</button>
      </div>
      <div class="actions">
        <a class="button text" href="/login/reset">Reset password</a>
        <a class="button text" href="/login/resend">Resend verification</a>
      </div>
    </form>
  `,
  );
}

export function createAccountView(view: AuthView = {}): Page {
  return authPage(
    "Create an account",
    `
    <form class="stack" method="post" action="/login/create" hx-post="/login/create" hx-status:422="swap:innerHTML target:#main">
      <h1 class="brand">Hello!</h1>
      <p class="muted">Create an account</p>
      ${message(view)}
      ${field("email", "Email", "email", view.email ?? "", "email")}
      ${field("new-password", "Password", "password", "", "new-password")}
      ${
      view.code ? field("invite", "Invite Code", "text", view.code, "off") : ""
    }
      ${captcha(view)}
      <div class="actions">
        <a class="button text" href="/login">Back</a>
        <button class="button" type="submit">Register</button>
      </div>
    </form>
  `,
  );
}

export function resetPasswordView(view: AuthView = {}): Page {
  return authPage(
    "Reset password",
    `
    <form class="stack" method="post" action="/login/reset" hx-post="/login/reset" hx-status:422="swap:innerHTML target:#main">
      <h1 class="brand">Reset password</h1>
      <p class="muted">Enter your email address and Stoat will send reset instructions.</p>
      ${message(view)}
      ${field("email", "Email", "email", view.email ?? "", "email")}
      ${captcha(view)}
      <div class="actions">
        <a class="button text" href="/login/auth">Back</a>
        <button class="button" type="submit">Send reset link</button>
      </div>
    </form>
  `,
  );
}

export function confirmResetPasswordView(
  token: string,
  view: AuthView = {},
): Page {
  return authPage(
    "Reset password",
    `
    <form class="stack" method="post" action="/login/reset/${
      escapeHtml(token)
    }" hx-post="/login/reset/${
      escapeHtml(token)
    }" hx-status:422="swap:innerHTML target:#main">
      <h1 class="brand">Reset password</h1>
      <p class="muted">Choose a new password for your account.</p>
      ${message(view)}
      ${field("new-password", "New password", "password", "", "new-password")}
      <label class="field">
        <span>Log out other sessions</span>
        <input name="log-out" type="checkbox" value="on" />
      </label>
      <div class="actions">
        <a class="button text" href="/login/auth">Back</a>
        <button class="button" type="submit">Reset</button>
      </div>
    </form>
  `,
  );
}

export function resendVerificationView(view: AuthView = {}): Page {
  return authPage(
    "Resend verification",
    `
    <form class="stack" method="post" action="/login/resend" hx-post="/login/resend" hx-status:422="swap:innerHTML target:#main">
      <h1 class="brand">Resend verification</h1>
      <p class="muted">Enter your email address to receive a new verification email.</p>
      ${message(view)}
      ${field("email", "Email", "email", view.email ?? "", "email")}
      ${captcha(view)}
      <div class="actions">
        <a class="button text" href="/login/auth">Back</a>
        <button class="button" type="submit">Resend</button>
      </div>
    </form>
  `,
  );
}

export function checkEmailView(view: AuthView = {}): Page {
  return authPage(
    "Check your email",
    `
    <section class="stack">
      <h1 class="brand">Check your email</h1>
      <p class="muted">Use the link Stoat sent to finish the account flow.</p>
      ${message(view)}
      <a class="button" href="/login/auth">Back to login</a>
    </section>
  `,
  );
}

export function simpleAuthMessageView(
  title: string,
  body: string,
  variant: "success" | "error" = "success",
): Page {
  return authPage(
    title,
    `
    <section class="stack">
      <h1 class="brand">${escapeHtml(title)}</h1>
      <div class="${variant}">${escapeHtml(body)}</div>
      <a class="button" href="/login/auth">Back to login</a>
    </section>
  `,
  );
}

function authPage(title: string, panel: string): Page {
  return {
    title,
    body: `<div class="auth-page"><div class="auth-panel">${panel}</div></div>`,
  };
}

function message(view: AuthView) {
  return view.error ? `<div class="error">${escapeHtml(view.error)}</div>` : "";
}

function captcha(view: AuthView) {
  if (!view.captchaSitekey) return "";

  return `
    <script src="https://js.hcaptcha.com/1/api.js" async defer></script>
    <div class="h-captcha" data-sitekey="${
    escapeHtml(view.captchaSitekey)
  }"></div>
  `;
}

function field(
  name: string,
  label: string,
  type: string,
  value: string,
  autocomplete: string,
) {
  return `
    <div class="field">
      <label for="${escapeHtml(name)}">${escapeHtml(label)}</label>
      <input id="${escapeHtml(name)}" name="${escapeHtml(name)}" type="${
    escapeHtml(type)
  }" value="${escapeHtml(value)}" autocomplete="${
    escapeHtml(autocomplete)
  }" required />
    </div>
  `;
}

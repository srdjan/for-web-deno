/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";
import { AuthMessage, AuthShell, Captcha, Field } from "./AuthShell.tsx";

export type AuthView = {
  readonly error?: string;
  readonly email?: string;
  readonly code?: string;
  readonly captchaSitekey?: string;
};

export type View = {
  readonly title: string;
  readonly body: VNode;
};

export function authHomeView(view: AuthView = {}): View {
  return {
    title: "Stoat",
    body: (
      <AuthShell>
        <section className="stack">
          <h1 className="brand">Stoat</h1>
          <p className="muted">Find your community, connect with the world.</p>
          <AuthMessage error={view.error} />
          <div className="stack">
            <a className="button" href="/login/auth">Log In</a>
            <a className="button secondary" href="/login/create">Sign Up</a>
          </div>
        </section>
      </AuthShell>
    ),
  };
}

export function loginFormView(view: AuthView = {}): View {
  return {
    title: "Sign into Stoat",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action="/login/auth"
          hx-post="/login/auth"
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Welcome!</h1>
          <p className="muted">Sign into Stoat</p>
          <AuthMessage error={view.error} />
          <Field
            name="email"
            label="Email"
            type="email"
            value={view.email}
            autocomplete="email"
          />
          <Field
            name="password"
            label="Password"
            type="password"
            autocomplete="current-password"
          />
          <div className="actions">
            <a className="button text" href="/login">Back</a>
            <button className="button" type="submit">Login</button>
          </div>
          <div className="actions">
            <a className="button text" href="/login/reset">Reset password</a>
            <a className="button text" href="/login/resend">
              Resend verification
            </a>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function createAccountView(view: AuthView = {}): View {
  return {
    title: "Create an account",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action="/login/create"
          hx-post="/login/create"
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Hello!</h1>
          <p className="muted">Create an account</p>
          <AuthMessage error={view.error} />
          <Field
            name="email"
            label="Email"
            type="email"
            value={view.email}
            autocomplete="email"
          />
          <Field
            name="new-password"
            label="Password"
            type="password"
            autocomplete="new-password"
          />
          {view.code
            ? (
              <Field
                name="invite"
                label="Invite Code"
                type="text"
                value={view.code}
                autocomplete="off"
              />
            )
            : null}
          <Captcha sitekey={view.captchaSitekey} />
          <div className="actions">
            <a className="button text" href="/login">Back</a>
            <button className="button" type="submit">Register</button>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function resetPasswordView(view: AuthView = {}): View {
  return {
    title: "Reset password",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action="/login/reset"
          hx-post="/login/reset"
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Reset password</h1>
          <p className="muted">
            Enter your email address and Stoat will send reset instructions.
          </p>
          <AuthMessage error={view.error} />
          <Field
            name="email"
            label="Email"
            type="email"
            value={view.email}
            autocomplete="email"
          />
          <Captcha sitekey={view.captchaSitekey} />
          <div className="actions">
            <a className="button text" href="/login/auth">Back</a>
            <button className="button" type="submit">Send reset link</button>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function confirmResetPasswordView(
  token: string,
  view: AuthView = {},
): View {
  const action = `/login/reset/${token}`;
  return {
    title: "Reset password",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action={action}
          hx-post={action}
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Reset password</h1>
          <p className="muted">Choose a new password for your account.</p>
          <AuthMessage error={view.error} />
          <Field
            name="new-password"
            label="New password"
            type="password"
            autocomplete="new-password"
          />
          <label className="field">
            <span>Log out other sessions</span>
            <input name="log-out" type="checkbox" value="on" />
          </label>
          <div className="actions">
            <a className="button text" href="/login/auth">Back</a>
            <button className="button" type="submit">Reset</button>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function resendVerificationView(view: AuthView = {}): View {
  return {
    title: "Resend verification",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action="/login/resend"
          hx-post="/login/resend"
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Resend verification</h1>
          <p className="muted">
            Enter your email address to receive a new verification email.
          </p>
          <AuthMessage error={view.error} />
          <Field
            name="email"
            label="Email"
            type="email"
            value={view.email}
            autocomplete="email"
          />
          <Captcha sitekey={view.captchaSitekey} />
          <div className="actions">
            <a className="button text" href="/login/auth">Back</a>
            <button className="button" type="submit">Resend</button>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function checkEmailView(view: AuthView = {}): View {
  return {
    title: "Check your email",
    body: (
      <AuthShell>
        <section className="stack">
          <h1 className="brand">Check your email</h1>
          <p className="muted">
            Use the link Stoat sent to finish the account flow.
          </p>
          <AuthMessage error={view.error} />
          <a className="button" href="/login/auth">Back to login</a>
        </section>
      </AuthShell>
    ),
  };
}

export function mfaChallengeView(
  ticket: string,
  view: AuthView & { allowedMethods?: readonly string[] } = {},
): View {
  return {
    title: "Two-factor verification",
    body: (
      <AuthShell>
        <form
          className="stack"
          method="post"
          action="/login/mfa"
          hx-post="/login/mfa"
          {...{ "hx-status:422": "swap:innerHTML target:#main" }}
        >
          <h1 className="brand">Verify</h1>
          <p className="muted">
            Enter the 6-digit code from your authenticator app or a recovery
            code.
          </p>
          <AuthMessage error={view.error} />
          <input type="hidden" name="ticket" value={ticket} />
          <Field
            name="code"
            label="Code"
            type="text"
            autocomplete="one-time-code"
          />
          <div className="actions">
            <a className="button text" href="/login/auth">Back</a>
            <button className="button" type="submit">Verify</button>
          </div>
        </form>
      </AuthShell>
    ),
  };
}

export function simpleAuthMessageView(
  title: string,
  body: string,
  variant: "success" | "error" = "success",
): View {
  return {
    title,
    body: (
      <AuthShell>
        <section className="stack">
          <h1 className="brand">{title}</h1>
          <div className={variant}>{body}</div>
          <a className="button" href="/login/auth">Back to login</a>
        </section>
      </AuthShell>
    ),
  };
}

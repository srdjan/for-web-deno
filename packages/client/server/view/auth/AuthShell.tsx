/** @jsxImportSource @stoat/hsx */
import type { VNode } from "@stoat/hsx";

export function AuthShell({ children }: { children: VNode }): VNode {
  return (
    <div className="auth-page">
      <div className="auth-panel">{children}</div>
    </div>
  );
}

export function AuthMessage({ error }: { error?: string }): VNode | null {
  if (!error) return null;
  return <div className="error">{error}</div>;
}

export type FieldProps = {
  readonly name: string;
  readonly label: string;
  readonly type: string;
  readonly value?: string;
  readonly autocomplete: string;
};

export function Field(props: FieldProps): VNode {
  return (
    <div className="field">
      <label htmlFor={props.name}>{props.label}</label>
      <input
        id={props.name}
        name={props.name}
        type={props.type}
        value={props.value ?? ""}
        autocomplete={props.autocomplete}
        required
      />
    </div>
  );
}

export function Captcha({ sitekey }: { sitekey?: string }): VNode | null {
  if (!sitekey) return null;
  return (
    <>
      <script src="https://js.hcaptcha.com/1/api.js" async defer></script>
      <div className="h-captcha" data-sitekey={sitekey}></div>
    </>
  );
}

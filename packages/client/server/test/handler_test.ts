import { assertEquals, assertStringIncludes } from "@std/assert";

import type { StoatApi } from "../infra/stoatApi.ts";
import { handleRoute } from "../http/handlers.ts";
import { readServerConfig } from "../config.ts";

Deno.test("GET /login/auth returns a full SSR login document", async () => {
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/login/auth"),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertStringIncludes(html, "<!DOCTYPE html>");
  assertStringIncludes(html, "Sign into Stoat");
  assertStringIncludes(html, 'hx-post="/login/auth"');
});

Deno.test("HTMX GET /login/auth returns only the fragment", async () => {
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/login/auth", {
      headers: { "HX-Request": "true" },
    }),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertEquals(html.includes("<!DOCTYPE html>"), false);
  assertStringIncludes(html, "Sign into Stoat");
});

Deno.test("GET / falls through without SSR session for legacy client state", async () => {
  const res = await handleRoute(testCaps(), new Request("https://app.test/"));
  assertEquals(res, undefined);
});

Deno.test("GET /login/create renders captcha when configured", async () => {
  const res = await handleRoute(
    testCaps(undefined, "site-key"),
    new Request("https://app.test/login/create"),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertStringIncludes(html, "https://js.hcaptcha.com/1/api.js");
  assertStringIncludes(html, 'data-sitekey="site-key"');
});

Deno.test("POST /login/auth sets SSR and temporary legacy cookies", async () => {
  const api: StoatApi = {
    post: <T>() =>
      Promise.resolve({
        tag: "ok",
        value: { _id: "sid", token: "tok", user_id: "uid" } as T,
      }),
    patch: () =>
      Promise.resolve({ tag: "error", status: 500, message: "unused" }),
    put: () =>
      Promise.resolve({ tag: "error", status: 500, message: "unused" }),
  };
  const body = new URLSearchParams({ email: "a@b.test", password: "password" });
  const res = await handleRoute(
    testCaps(api),
    new Request("http://app.test/login/auth", {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded" },
    }),
  );

  assertEquals(res?.status, 303);
  assertEquals(res?.headers.get("location"), "/app");
  assertStringIncludes(res!.headers.get("set-cookie") ?? "", "stoat_session=");
  assertStringIncludes(
    res!.headers.get("set-cookie") ?? "",
    "stoat_legacy_session=",
  );
});

Deno.test("POST /login/create forwards captcha token", async () => {
  let postedBody: unknown;
  const api: StoatApi = {
    post: <T>(_path: string, body: unknown) => {
      postedBody = body;
      return Promise.resolve({ tag: "ok", value: undefined as T });
    },
    patch: () =>
      Promise.resolve({ tag: "error", status: 500, message: "unused" }),
    put: () =>
      Promise.resolve({ tag: "error", status: 500, message: "unused" }),
  };

  const body = new URLSearchParams({
    email: "a@b.test",
    "new-password": "password",
    "h-captcha-response": "captcha-token",
  });
  const res = await handleRoute(
    testCaps(api, "site-key"),
    new Request("https://app.test/login/create", {
      method: "POST",
      body,
      headers: { "content-type": "application/x-www-form-urlencoded" },
    }),
  );

  assertEquals(res?.status, 200);
  assertEquals(postedBody, {
    email: "a@b.test",
    password: "password",
    captcha: "captcha-token",
  });
});

function testCaps(api: StoatApi = {
  post: () => Promise.resolve({ tag: "error", status: 500, message: "unused" }),
  patch: () =>
    Promise.resolve({ tag: "error", status: 500, message: "unused" }),
  put: () => Promise.resolve({ tag: "error", status: 500, message: "unused" }),
}, captchaSitekey = "") {
  return {
    api,
    config: readServerConfig({
      apiUrl: "https://api.test",
      sessionSecret: "test-secret",
      envValues: {
        VITE_API_URL: "",
        VITE_WS_URL: "",
        VITE_MEDIA_URL: "",
        VITE_PROXY_URL: "",
        VITE_HCAPTCHA_SITEKEY: captchaSitekey,
        VITE_CFG_ENABLE_VIDEO: "",
        VITE_GIFBOX_URL: "",
        VITE_RNNOISE_WORKLET_CDN_URL: "",
      },
    }),
  };
}

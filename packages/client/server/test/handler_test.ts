import { assertEquals, assertStringIncludes } from "@std/assert";

import type { StoatApi } from "../infra/stoatApi.ts";
import { createEventBridge } from "../infra/eventBridge.ts";
import { createMessageCache } from "../infra/messageCache.ts";
import { handleRoute } from "../http/handlers.ts";
import { readServerConfig } from "../config.ts";
import { makeSessionCookies } from "../session.ts";

const TEST_SECRET = "test-secret";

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

Deno.test("GET / redirects to /login when no SSR session", async () => {
  const res = await handleRoute(testCaps(), new Request("https://app.test/"));
  assertEquals(res?.status, 303);
  assertEquals(res?.headers.get("location"), "/login");
});

Deno.test("GET / redirects to /app when a session is present", async () => {
  const cookieHeader = await sessionCookieHeader();
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 303);
  assertEquals(res?.headers.get("location"), "/app");
});

Deno.test("GET /app without a session redirects to /login", async () => {
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/app"),
  );
  assertEquals(res?.status, 303);
  assertEquals(res?.headers.get("location"), "/login");
});

Deno.test("GET /app with a session renders the shell", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: <T>() =>
      Promise.resolve({ tag: "ok", value: { username: "ada" } as T }),
  };
  const res = await handleRoute(
    testCaps(api),
    new Request("https://app.test/app", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertStringIncludes(html, "<!DOCTYPE html>");
  assertStringIncludes(html, "Stoat");
  assertStringIncludes(html, "Logout");
});

Deno.test("GET /settings renders the default account section", async () => {
  const cookieHeader = await sessionCookieHeader();
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/settings", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertStringIncludes(html, "Settings");
  assertStringIncludes(html, "Account");
});

Deno.test("GET /channel/:id renders the channel view with messages", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: <T>(path: string) => {
      if (path === "/users/@me") {
        return Promise.resolve({ tag: "ok", value: { username: "ada" } as T });
      }
      if (path === "/channels/ch1") {
        return Promise.resolve({
          tag: "ok",
          value: {
            _id: "ch1",
            name: "general",
            channel_type: "TextChannel",
          } as T,
        });
      }
      if (path.startsWith("/channels/ch1/messages")) {
        return Promise.resolve({
          tag: "ok",
          value: [
            {
              _id: "01J5KZGM00000000000000ZZZB",
              channel: "ch1",
              author: "uid",
              content: "hello world",
            },
            {
              _id: "01J5KZGM00000000000000ZZZA",
              channel: "ch1",
              author: "uid",
              content: "earlier",
            },
          ] as T,
        });
      }
      return Promise.resolve({ tag: "error", status: 404, message: "nf" });
    },
  };
  const res = await handleRoute(
    testCaps(api),
    new Request("https://app.test/channel/ch1", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 200);
  const html = await res!.text();
  assertStringIncludes(html, "general");
  assertStringIncludes(html, "hello world");
  assertStringIncludes(html, "earlier");
  assertStringIncludes(html, 'id="msg-list"');
});

Deno.test("GET /channel/:id/messages returns only a pagination fragment", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: <T>(path: string) => {
      if (path.startsWith("/channels/ch1/messages")) {
        return Promise.resolve({
          tag: "ok",
          value: [
            {
              _id: "01J5KZGM00000000000000ZZZ9",
              channel: "ch1",
              author: "uid",
              content: "older message",
            },
          ] as T,
        });
      }
      return Promise.resolve({ tag: "error", status: 404, message: "nf" });
    },
  };
  const res = await handleRoute(
    testCaps(api),
    new Request(
      "https://app.test/channel/ch1/messages?before=01J5KZGM00000000000000ZZZA",
      { headers: { cookie: cookieHeader } },
    ),
  );
  assertEquals(res?.status, 200);
  const html = await res!.text();
  assertEquals(html.includes("<!DOCTYPE html>"), false);
  assertStringIncludes(html, "older message");
});

Deno.test("GET /channel/:id with missing channel renders an error", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: () =>
      Promise.resolve({ tag: "error", status: 404, message: "not found" }),
  };
  const res = await handleRoute(
    testCaps(api),
    new Request("https://app.test/channel/missing", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 404);
  const html = await res!.text();
  assertStringIncludes(html, "Channel not found.");
});

Deno.test("POST /channel/:id/messages broadcasts via SSE and returns fragment", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    post: <T>(path: string) => {
      if (path === "/channels/ch1/messages") {
        return Promise.resolve({
          tag: "ok",
          value: {
            _id: "01J5KZGM00000000000000ZZZC",
            channel: "ch1",
            author: "uid",
            content: "hi from W3",
          } as T,
        });
      }
      return Promise.resolve({ tag: "error", status: 500, message: "x" });
    },
  };
  const caps = testCaps(api);
  const events: unknown[] = [];
  const unsubscribe = caps.events.subscribe(
    "uid" as never,
    (e) => events.push(e),
  );

  const body = new URLSearchParams({ content: "hi from W3" });
  const res = await handleRoute(
    caps,
    new Request("https://app.test/channel/ch1/messages", {
      method: "POST",
      body,
      headers: {
        cookie: cookieHeader,
        "content-type": "application/x-www-form-urlencoded",
      },
    }),
  );
  unsubscribe();

  assertEquals(res?.status, 201);
  const html = await res!.text();
  assertStringIncludes(html, "hi from W3");
  assertEquals(events.length, 1);
  assertEquals(
    (events[0] as { kind: string }).kind,
    "message",
  );
  assertEquals(
    (events[0] as { originSessionId: string }).originSessionId,
    "sid",
  );
});

Deno.test("POST /channel/:id/messages rejects empty content", async () => {
  const cookieHeader = await sessionCookieHeader();
  const body = new URLSearchParams({ content: "" });
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/channel/ch1/messages", {
      method: "POST",
      body,
      headers: {
        cookie: cookieHeader,
        "content-type": "application/x-www-form-urlencoded",
      },
    }),
  );
  assertEquals(res?.status, 422);
});

Deno.test("POST /channel/:id/typing publishes after upstream success", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    post: <T>(path: string) => {
      if (path === "/channels/ch1/typing") {
        return Promise.resolve({ tag: "ok", value: undefined as T });
      }
      return Promise.resolve({ tag: "error", status: 500, message: "x" });
    },
  };
  const caps = testCaps(api);
  const events: unknown[] = [];
  const unsubscribe = caps.events.subscribe(
    "uid" as never,
    (e) => events.push(e),
  );
  const res = await handleRoute(
    caps,
    new Request("https://app.test/channel/ch1/typing", {
      method: "POST",
      headers: { cookie: cookieHeader },
    }),
  );
  unsubscribe();
  assertEquals(res?.status, 204);
  assertEquals(events.length, 1);
  assertEquals((events[0] as { kind: string }).kind, "typing");
});

Deno.test("POST /channel/:id/typing does not publish after upstream denial", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    post: () =>
      Promise.resolve({ tag: "error", status: 403, message: "forbidden" }),
  };
  const caps = testCaps(api);
  const events: unknown[] = [];
  const unsubscribe = caps.events.subscribe(
    "uid" as never,
    (e) => events.push(e),
  );
  const res = await handleRoute(
    caps,
    new Request("https://app.test/channel/ch1/typing", {
      method: "POST",
      headers: { cookie: cookieHeader },
    }),
  );
  unsubscribe();
  assertEquals(res?.status, 403);
  assertEquals(events.length, 0);
});

Deno.test("GET /events without session redirects to /login", async () => {
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/events"),
  );
  assertEquals(res?.status, 303);
});

Deno.test("GET /events requires a channel scope", async () => {
  const cookieHeader = await sessionCookieHeader();
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/events", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 400);
});

Deno.test("GET /events denies inaccessible channel streams", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: () =>
      Promise.resolve({ tag: "error", status: 403, message: "forbidden" }),
  };
  const res = await handleRoute(
    testCaps(api),
    new Request("https://app.test/events?channel=private", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 403);
});

Deno.test("GET /events streams after channel authorization", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: <T>(path: string) => {
      if (path === "/channels/ch1") {
        return Promise.resolve({ tag: "ok", value: { _id: "ch1" } as T });
      }
      return Promise.resolve({ tag: "error", status: 404, message: "nf" });
    },
  };
  const res = await handleRoute(
    testCaps(api),
    new Request("https://app.test/events?channel=ch1", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(res?.status, 200);
  assertStringIncludes(
    res!.headers.get("content-type") ?? "",
    "text/event-stream",
  );
  // Drain the stream once to release the keep-alive interval.
  const reader = res!.body!.getReader();
  await reader.cancel();
});

Deno.test("GET /events suppresses the origin session message echo", async () => {
  const cookieHeader = await sessionCookieHeader();
  const api: StoatApi = {
    ...errorApi(),
    get: <T>(path: string) => {
      if (path === "/channels/ch1") {
        return Promise.resolve({ tag: "ok", value: { _id: "ch1" } as T });
      }
      return Promise.resolve({ tag: "error", status: 404, message: "nf" });
    },
    post: <T>(path: string) => {
      if (path === "/channels/ch1/messages") {
        return Promise.resolve({
          tag: "ok",
          value: {
            _id: "01J5KZGM00000000000000ZZZC",
            channel: "ch1",
            author: "uid",
            content: "same session",
          } as T,
        });
      }
      return Promise.resolve({ tag: "error", status: 500, message: "x" });
    },
  };
  const caps = testCaps(api);
  const stream = await handleRoute(
    caps,
    new Request("https://app.test/events?channel=ch1", {
      headers: { cookie: cookieHeader },
    }),
  );
  assertEquals(stream?.status, 200);
  const reader = stream!.body!.getReader();
  await reader.read();

  const body = new URLSearchParams({ content: "same session" });
  const post = await handleRoute(
    caps,
    new Request("https://app.test/channel/ch1/messages", {
      method: "POST",
      body,
      headers: {
        cookie: cookieHeader,
        "content-type": "application/x-www-form-urlencoded",
      },
    }),
  );
  assertEquals(post?.status, 201);

  const next = await Promise.race([
    reader.read().then(() => "event"),
    new Promise<"timeout">((resolve) =>
      setTimeout(() => resolve("timeout"), 20)
    ),
  ]);
  await reader.cancel();
  assertEquals(next, "timeout");
});

Deno.test("HTMX GET /settings/profile targeting settings-pane returns only the pane", async () => {
  const cookieHeader = await sessionCookieHeader();
  const res = await handleRoute(
    testCaps(),
    new Request("https://app.test/settings/profile", {
      headers: {
        cookie: cookieHeader,
        "HX-Request": "true",
        "HX-Target": "settings-pane",
      },
    }),
  );
  assertEquals(res?.status, 200);

  const html = await res!.text();
  assertEquals(html.includes("<!DOCTYPE html>"), false);
  assertStringIncludes(html, "Profile");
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

Deno.test("POST /login/auth sets the encrypted SSR session cookie", async () => {
  const api: StoatApi = {
    ...errorApi(),
    post: <T>() =>
      Promise.resolve({
        tag: "ok",
        value: { _id: "sid", token: "tok", user_id: "uid" } as T,
      }),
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
});

Deno.test("POST /login/create forwards captcha token", async () => {
  let postedBody: unknown;
  const api: StoatApi = {
    ...errorApi(),
    post: <T>(_path: string, body: unknown) => {
      postedBody = body;
      return Promise.resolve({ tag: "ok", value: undefined as T });
    },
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

function errorApi(): StoatApi {
  const error = () =>
    Promise.resolve(
      { tag: "error" as const, status: 500, message: "unused" },
    );
  return { get: error, post: error, patch: error, put: error };
}

async function sessionCookieHeader(): Promise<string> {
  const cookies = await makeSessionCookies(
    { id: "sid", token: "tok", userId: "uid" },
    TEST_SECRET,
    false,
  );
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

function testCaps(
  api: StoatApi = errorApi(),
  captchaSitekey = "",
) {
  return {
    api,
    cache: createMessageCache(),
    events: createEventBridge(),
    config: readServerConfig({
      apiUrl: "https://api.test",
      livekitUrl: "wss://lk.test",
      sessionSecret: TEST_SECRET,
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

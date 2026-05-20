import { assertEquals } from "@std/assert";

import { parseRoute } from "../http/routes.ts";

Deno.test("parseRoute maps public auth routes", () => {
  assertEquals(parseRoute(new URL("https://app.test/")), { tag: "home" });
  assertEquals(parseRoute(new URL("https://app.test/login")), {
    tag: "loginHome",
  });
  assertEquals(parseRoute(new URL("https://app.test/login/auth")), {
    tag: "loginAuth",
  });
  assertEquals(parseRoute(new URL("https://app.test/login/create/Testers")), {
    tag: "loginCreate",
    code: "Testers",
  });
  assertEquals(parseRoute(new URL("https://app.test/login/reset/token")), {
    tag: "loginConfirmReset",
    token: "token",
  });
});

Deno.test("parseRoute maps migrated app routes", () => {
  assertEquals(parseRoute(new URL("https://app.test/app")), { tag: "app" });
  assertEquals(parseRoute(new URL("https://app.test/friends")), {
    tag: "friends",
  });
  assertEquals(parseRoute(new URL("https://app.test/settings")), {
    tag: "settings",
    section: undefined,
  });
  assertEquals(parseRoute(new URL("https://app.test/settings/profile")), {
    tag: "settings",
    section: "profile",
  });
  assertEquals(parseRoute(new URL("https://app.test/discover")), {
    tag: "discover",
    section: undefined,
  });
  assertEquals(parseRoute(new URL("https://app.test/invite/abc123")), {
    tag: "invite",
    code: "abc123",
  });
  assertEquals(parseRoute(new URL("https://app.test/bot/abc123")), {
    tag: "bot",
    code: "abc123",
  });
});

Deno.test("parseRoute maps server and channel routes", () => {
  assertEquals(parseRoute(new URL("https://app.test/server/srv1")), {
    tag: "serverHome",
    serverId: "srv1",
  });
  assertEquals(
    parseRoute(new URL("https://app.test/server/srv1/channel/ch1")),
    { tag: "serverChannel", serverId: "srv1", channelId: "ch1" },
  );
  assertEquals(parseRoute(new URL("https://app.test/channel/ch1")), {
    tag: "channel",
    channelId: "ch1",
  });
  assertEquals(
    parseRoute(new URL("https://app.test/channel/ch1/messages")),
    { tag: "channelMessages", channelId: "ch1" },
  );
});

Deno.test("parseRoute returns unmigrated for unknown paths", () => {
  assertEquals(parseRoute(new URL("https://app.test/pwa")), {
    tag: "unmigrated",
  });
  assertEquals(parseRoute(new URL("https://app.test/dev")), {
    tag: "unmigrated",
  });
});

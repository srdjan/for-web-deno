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

Deno.test("parseRoute leaves unmigrated app routes for legacy SPA fallback", () => {
  assertEquals(parseRoute(new URL("https://app.test/friends")), {
    tag: "unmigrated",
  });
  assertEquals(parseRoute(new URL("https://app.test/channel/abc")), {
    tag: "unmigrated",
  });
});

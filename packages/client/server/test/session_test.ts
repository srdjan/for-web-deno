import { assert, assertEquals } from "@std/assert";

import {
  makeSessionCookies,
  parseCookies,
  readSessionCookie,
} from "../session.ts";

Deno.test("session cookie round trips through encryption", async () => {
  const cookies = await makeSessionCookies(
    {
      id: "session-id",
      token: "secret-token",
      userId: "user-id",
    },
    "test-secret",
    false,
  );

  const sessionCookie = cookies.find((cookie) =>
    cookie.startsWith("stoat_session=")
  );
  assert(sessionCookie);

  const req = new Request("https://app.test/", {
    headers: { cookie: sessionCookie.split(";")[0] },
  });
  const session = await readSessionCookie(req, "test-secret");

  assertEquals(session?.id, "session-id");
  assertEquals(session?.token, "secret-token");
  assertEquals(session?.userId, "user-id");
});

Deno.test("parseCookies handles multiple cookies", () => {
  assertEquals(parseCookies("a=1; stoat_session=abc%2Edef; empty="), {
    a: "1",
    stoat_session: "abc.def",
    empty: "",
  });
});

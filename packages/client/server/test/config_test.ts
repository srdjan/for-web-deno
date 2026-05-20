import { assertEquals, assertThrows } from "@std/assert";

import { readServerConfig } from "../config.ts";

Deno.test("readServerConfig rejects a missing SESSION_SECRET", () => {
  withSessionSecret(undefined, () => {
    assertThrows(
      () => readServerConfig(),
      Error,
      "SESSION_SECRET must be set",
    );
  });
});

Deno.test("readServerConfig rejects a blank SESSION_SECRET", () => {
  withSessionSecret("  ", () => {
    assertThrows(
      () => readServerConfig(),
      Error,
      "SESSION_SECRET must be set",
    );
  });
});

Deno.test("readServerConfig accepts an explicit session secret override", () => {
  withSessionSecret(undefined, () => {
    const config = readServerConfig({ sessionSecret: "test-secret" });

    assertEquals(config.sessionSecret, "test-secret");
  });
});

function withSessionSecret(value: string | undefined, fn: () => void): void {
  const previous = Deno.env.get("SESSION_SECRET");

  try {
    if (value === undefined) Deno.env.delete("SESSION_SECRET");
    else Deno.env.set("SESSION_SECRET", value);

    fn();
  } finally {
    if (previous === undefined) Deno.env.delete("SESSION_SECRET");
    else Deno.env.set("SESSION_SECRET", previous);
  }
}

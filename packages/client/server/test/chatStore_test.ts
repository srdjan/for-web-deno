import { assertEquals, assertExists } from "@std/assert";

import { ChannelId, UserId } from "../domain/mod.ts";
import { createKvChatStore, seedKv } from "../infra/chatStore.ts";
import { demoSeed } from "../infra/fixtures.ts";

async function freshStore() {
  const kv = await Deno.openKv(":memory:");
  await seedKv(kv, demoSeed);
  return { kv, store: createKvChatStore(kv) };
}

Deno.test("authenticate accepts seeded credentials, rejects the rest", async () => {
  const { kv, store } = await freshStore();
  try {
    const session = await store.authenticate("ada@stoat.test", "password123");
    assertExists(session);
    assertEquals(session.userId, "ada");

    assertEquals(
      await store.authenticate("ada@stoat.test", "wrong"),
      undefined,
    );
    assertEquals(
      await store.authenticate("nobody@stoat.test", "password123"),
      undefined,
    );
  } finally {
    kv.close();
  }
});

Deno.test("getSession round-trips an authenticated session", async () => {
  const { kv, store } = await freshStore();
  try {
    const session = await store.authenticate("ada@stoat.test", "password123");
    assertExists(session);
    const found = await store.getSession(session.token);
    assertEquals(found?.userId, "ada");
    assertEquals(await store.getSession("tok_missing"), undefined);
  } finally {
    kv.close();
  }
});

Deno.test("appendMessage then listMessages pages newest-first with before", async () => {
  const { kv, store } = await freshStore();
  try {
    const channel = ChannelId("chan-random");
    const author = UserId("ada");
    await store.appendMessage(channel, author, "alpha");
    const beta = await store.appendMessage(channel, author, "beta");
    const gamma = await store.appendMessage(channel, author, "gamma");

    const recent = await store.listMessages(channel, { limit: 2 });
    assertEquals(recent.map((m) => m.content), ["gamma", "beta"]);

    const before = await store.listMessages(channel, {
      before: gamma.id,
      limit: 50,
    });
    assertEquals(before[0].content, "beta");
    assertEquals(before.some((m) => m.id === gamma.id), false);
    assertEquals(before.some((m) => m.id === beta.id), true);
  } finally {
    kv.close();
  }
});

Deno.test("listServers, listUsers, listDmChannels expose the seed", async () => {
  const { kv, store } = await freshStore();
  try {
    assertEquals((await store.listServers()).map((s) => s.name), ["Stoat HQ"]);
    assertEquals((await store.listUsers()).length, 2);
    assertEquals(
      (await store.listDmChannels()).map((d) => d.id),
      ["dm-ada-bob"],
    );
  } finally {
    kv.close();
  }
});

Deno.test("seedKv is idempotent", async () => {
  const kv = await Deno.openKv(":memory:");
  try {
    await seedKv(kv, demoSeed);
    await seedKv(kv, demoSeed);
    assertEquals((await createKvChatStore(kv).listUsers()).length, 2);
  } finally {
    kv.close();
  }
});

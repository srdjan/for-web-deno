import { assertEquals } from "@std/assert";

import { ChannelId, UserId } from "../domain/mod.ts";
import type { BridgeEvent } from "../infra/eventBridge.ts";
import { createKvEventBridge } from "../infra/kvEventBridge.ts";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitFor(cond: () => boolean, timeoutMs: number) {
  const start = Date.now();
  while (!cond() && Date.now() - start < timeoutMs) {
    await delay(25);
  }
}

// Two bridges over one shared on-disk KV stand in for two Deno Deploy
// instances. (":memory:" is unique per open, so it cannot prove cross-instance
// fan-out.)
Deno.test("kvEventBridge fans an event from one instance to another", async () => {
  const dir = await Deno.makeTempDir();
  const path = `${dir}/events.db`;
  const kvA = await Deno.openKv(path);
  const kvB = await Deno.openKv(path);
  const bridgeA = createKvEventBridge(kvA);
  const bridgeB = createKvEventBridge(kvB);

  const received: BridgeEvent[] = [];
  bridgeB.subscribe(UserId("bob"), (e) => received.push(e));

  // Let bridgeB's watch loop initialize its cursor before A publishes.
  await delay(150);

  bridgeA.publish({
    kind: "message",
    channelId: ChannelId("chan-general"),
    html: "<article>hi from A</article>",
    originSessionId: "sid-a",
  });

  await waitFor(() => received.length > 0, 3000);

  assertEquals(received.length, 1);
  assertEquals(received[0].kind, "message");
  if (received[0].kind === "message") {
    assertEquals(received[0].html, "<article>hi from A</article>");
  }

  kvA.close();
  kvB.close();
  await Deno.remove(dir, { recursive: true });
});

Deno.test("kvEventBridge delivers to local subscribers synchronously", async () => {
  const kv = await Deno.openKv(":memory:");
  try {
    const bridge = createKvEventBridge(kv);
    const received: BridgeEvent[] = [];
    bridge.subscribe(UserId("ada"), (e) => received.push(e));

    bridge.publish({
      kind: "typing",
      channelId: ChannelId("chan-general"),
      userId: UserId("ada"),
    });

    // Local delivery happens in publish(), before any KV round-trip.
    assertEquals(received.length, 1);
    assertEquals(received[0].kind, "typing");
  } finally {
    kv.close();
  }
});

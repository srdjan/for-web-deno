// EventBridge backed by Deno KV so server-sent events fan out across every
// Deno Deploy instance, not just the one that handled the POST. Local
// subscribers are still delivered to synchronously; other instances pick the
// event up through a kv.watch on a single ["eventTip"] version key.
//
// A single global tip key means every instance wakes on every message
// app-wide. For a small self-hosted deployment the message volume makes that
// a non-issue, and it keeps the watch set fixed instead of per-channel.

import {
  type BridgeEvent,
  createSubscriberRegistry,
  type EventBridge,
} from "./eventBridge.ts";
import { ulid } from "./ulid.ts";

// Events only need to outlive kv.watch latency; a short TTL keeps the
// ["event", *] keyspace from growing.
const EVENT_TTL_MS = 30_000;

export function createKvEventBridge(kv: Deno.Kv): EventBridge {
  const registry = createSubscriberRegistry();
  // Ids this instance published, mapped to when they may be forgotten. The
  // pump must skip them (its own kv.watch sees them too), but an id the pump
  // never observes - the event expired before the loop reached it - would
  // leak without the TTL sweep in publish(). Past EVENT_TTL_MS the KV entry
  // is gone, so the id can no longer be double-delivered and is safe to drop.
  const locallyPublished = new Map<string, number>();

  const persist = async (id: string, event: BridgeEvent): Promise<void> => {
    await kv.atomic()
      .set(["event", id], event, { expireIn: EVENT_TTL_MS })
      .set(["eventTip"], id)
      .commit();
  };

  // Watches the ["eventTip"] version key; whenever it advances, replays the
  // new ["event", *] entries to local subscribers. Runs for the process
  // lifetime.
  const pump = async (): Promise<void> => {
    // Start from the current tip so a restart does not replay history.
    let cursor = (await kv.get<string>(["eventTip"])).value ?? "";
    for await (const [tipEntry] of kv.watch([["eventTip"]])) {
      const tip = typeof tipEntry.value === "string" ? tipEntry.value : "";
      if (!tip || tip <= cursor) continue;
      let maxSeen = cursor;
      for await (
        const entry of kv.list<BridgeEvent>({
          prefix: ["event"],
          start: ["event", cursor],
        })
      ) {
        const id = String(entry.key[1]);
        if (id <= cursor) continue; // `start` is inclusive; skip the cursor
        if (!locallyPublished.delete(id)) registry.deliver(entry.value);
        if (id > maxSeen) maxSeen = id;
      }
      cursor = maxSeen;
    }
  };

  pump().catch((err) => {
    console.error("kvEventBridge watch loop stopped:", err);
  });

  return {
    subscribe: registry.subscribe,

    publish(event) {
      // Local subscribers get the event immediately; other instances pick it
      // up through the watch loop. KV persistence is fire-and-forget so the
      // request that triggered the publish is not blocked on it.
      registry.deliver(event);

      const now = Date.now();
      for (const [publishedId, expiry] of locallyPublished) {
        if (expiry <= now) locallyPublished.delete(publishedId);
      }
      const id = ulid();
      locallyPublished.set(id, now + EVENT_TTL_MS);
      persist(id, event).catch(() => locallyPublished.delete(id));
    },
  };
}

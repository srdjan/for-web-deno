// In-process pub/sub that fans server-side events out to connected SSE
// streams. The SSE handler filters by the channel the user is currently
// viewing so events for other channels do not enqueue on every connection.

import type { ChannelId, UserId } from "../domain/mod.ts";

export type BridgeEvent =
  | {
    readonly kind: "message";
    readonly channelId: ChannelId;
    readonly html: string;
    readonly originSessionId?: string;
  }
  | {
    readonly kind: "messageDelete";
    readonly channelId: ChannelId;
    readonly messageId: string;
  }
  | {
    readonly kind: "typing";
    readonly channelId: ChannelId;
    readonly userId: UserId;
    readonly originSessionId?: string;
  };

export type EventListener = (event: BridgeEvent) => void;

export type EventBridge = {
  subscribe(userId: UserId, listener: EventListener): () => void;
  publish(event: BridgeEvent): void;
};

// The local-fanout core shared by every EventBridge: a per-user listener
// registry plus a `deliver` that calls every listener. createKvEventBridge
// builds on this and layers cross-instance propagation on top.
export type SubscriberRegistry = {
  subscribe(userId: UserId, listener: EventListener): () => void;
  deliver(event: BridgeEvent): void;
};

export function createSubscriberRegistry(): SubscriberRegistry {
  const subscribers = new Map<UserId, Set<EventListener>>();

  return {
    subscribe(userId, listener) {
      let set = subscribers.get(userId);
      if (!set) {
        set = new Set();
        subscribers.set(userId, set);
      }
      set.add(listener);
      return () => {
        set!.delete(listener);
        if (set!.size === 0) subscribers.delete(userId);
      };
    },
    deliver(event) {
      for (const set of subscribers.values()) {
        for (const listener of set) {
          // A listener throwing must not break sibling deliveries.
          try {
            listener(event);
          } catch {
            // intentionally swallowed
          }
        }
      }
    },
  };
}

export function createEventBridge(): EventBridge {
  const registry = createSubscriberRegistry();
  return { subscribe: registry.subscribe, publish: registry.deliver };
}

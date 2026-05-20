export type SseEvent = {
  readonly event: string;
  readonly data: string;
  readonly id?: string;
};

export type SseController = {
  send(event: SseEvent): void;
  comment(text: string): void;
  close(): void;
};

const ENCODER = new TextEncoder();
const KEEPALIVE_MS = 15_000;

export function sseResponse(
  setup: (controller: SseController) => () => void,
): Response {
  let interval: number | undefined;
  let cleanup: () => void = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      const sse: SseController = {
        send(event) {
          const lines: string[] = [];
          if (event.id) lines.push(`id: ${event.id}`);
          lines.push(`event: ${event.event}`);
          for (const dataLine of event.data.split("\n")) {
            lines.push(`data: ${dataLine}`);
          }
          lines.push("", "");
          streamController.enqueue(ENCODER.encode(lines.join("\n")));
        },
        comment(text) {
          streamController.enqueue(ENCODER.encode(`: ${text}\n\n`));
        },
        close() {
          streamController.close();
        },
      };

      cleanup = setup(sse);

      // Keep-alive heartbeat so reverse proxies (Deno Deploy, Cloudflare,
      // nginx) don't sever the connection on idle.
      interval = setInterval(() => sse.comment("keepalive"), KEEPALIVE_MS);
    },
    cancel() {
      if (interval !== undefined) clearInterval(interval);
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "connection": "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}

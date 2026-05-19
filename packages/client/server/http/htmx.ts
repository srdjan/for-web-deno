export type HtmxRequest = {
  isHtmx: boolean;
  requestType: "boosted" | "history-restore" | "plain";
  target?: string;
};

export function getHtmxRequest(req: Request): HtmxRequest {
  const isHtmx = req.headers.get("HX-Request") === "true";
  const boosted = req.headers.get("HX-Boosted") === "true";
  const historyRestore = req.headers.get("HX-History-Restore-Request") ===
    "true";

  return {
    isHtmx,
    requestType: historyRestore
      ? "history-restore"
      : boosted
      ? "boosted"
      : "plain",
    target: req.headers.get("HX-Target") ?? undefined,
  };
}

export function varyHtmx(headers = new Headers()): Headers {
  headers.append(
    "vary",
    "HX-Request, HX-Boosted, HX-History-Restore-Request, HX-Target",
  );
  return headers;
}

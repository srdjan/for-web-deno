export type ApiResult<T> =
  | { tag: "ok"; value: T }
  | { tag: "error"; status: number; message: string };

export type StoatApi = {
  post<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
  patch<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
  put<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
};

export function createStoatApi(baseUrl: string): StoatApi {
  return {
    post: (path, body, token) => sendJson(baseUrl, "POST", path, body, token),
    patch: (path, body, token) => sendJson(baseUrl, "PATCH", path, body, token),
    put: (path, body, token) => sendJson(baseUrl, "PUT", path, body, token),
  };
}

async function sendJson<T>(
  baseUrl: string,
  method: "PATCH" | "POST" | "PUT",
  path: string,
  body: unknown,
  token?: string,
): Promise<ApiResult<T>> {
  const res = await fetch(joinApiPath(baseUrl, path), {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { "x-session-token": token } : {}),
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let payload: unknown = undefined;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    return {
      tag: "error",
      status: res.status,
      message: extractError(payload) ??
        `Upstream request failed: ${res.status}`,
    };
  }

  return { tag: "ok", value: payload as T };
}

function joinApiPath(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function extractError(payload: unknown): string | undefined {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return undefined;

  const value = payload as Record<string, unknown>;
  if (typeof value.error === "string") return value.error;
  if (typeof value.type === "string") return value.type;
  if (typeof value.message === "string") return value.message;

  return undefined;
}

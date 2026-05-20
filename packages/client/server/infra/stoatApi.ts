// The StoatApi port: the contract between the HTTP handlers and the backend.
// The app implements it with localStoatApi over a Deno KV ChatStore - there is
// no external backend to call.

export type ApiResult<T> =
  | { tag: "ok"; value: T }
  | { tag: "error"; status: number; message: string };

export type StoatApi = {
  get<T>(path: string, token?: string): Promise<ApiResult<T>>;
  post<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
  patch<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
  put<T>(path: string, body: unknown, token?: string): Promise<ApiResult<T>>;
};

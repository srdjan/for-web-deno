export type SessionCookie = {
  id: string;
  token: string;
  userId: string;
  issuedAt: number;
};

const SESSION_COOKIE = "stoat_session";
const LEGACY_COOKIE = "stoat_legacy_session";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};

  return Object.fromEntries(
    header.split(";").flatMap((raw) => {
      const index = raw.indexOf("=");
      if (index === -1) return [];

      const key = raw.slice(0, index).trim();
      const value = raw.slice(index + 1).trim();
      if (!key) return [];

      return [[key, decodeURIComponent(value)]];
    }),
  );
}

export async function readSessionCookie(
  req: Request,
  secret: string,
): Promise<SessionCookie | undefined> {
  const value = parseCookies(req.headers.get("cookie"))[SESSION_COOKIE];
  if (!value) return undefined;

  try {
    const data = await unseal(value, secret) as Partial<SessionCookie>;
    if (
      typeof data.id === "string" &&
      typeof data.token === "string" &&
      typeof data.userId === "string" &&
      typeof data.issuedAt === "number"
    ) {
      return data as SessionCookie;
    }
  } catch {
    return undefined;
  }
}

export async function makeSessionCookies(
  session: Omit<SessionCookie, "issuedAt">,
  secret: string,
  secure = true,
): Promise<string[]> {
  const fullSession: SessionCookie = { ...session, issuedAt: Date.now() };
  const sealed = await seal(fullSession, secret);
  const legacySession = encodeURIComponent(JSON.stringify({
    _id: fullSession.id,
    token: fullSession.token,
    userId: fullSession.userId,
    valid: true,
  }));

  const secureFlag = secure ? "; Secure" : "";
  return [
    `${SESSION_COOKIE}=${sealed}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE_SECONDS}${secureFlag}`,
    `${LEGACY_COOKIE}=${legacySession}; Path=/; SameSite=Lax; Max-Age=300${secureFlag}`,
  ];
}

export function clearSessionCookies(): string[] {
  return [
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`,
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    `${LEGACY_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0; Secure`,
    `${LEGACY_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`,
  ];
}

async function seal(value: unknown, secret: string): Promise<string> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const key = await importKey(secret);
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded),
  );

  return `${base64UrlEncode(iv)}.${base64UrlEncode(cipher)}`;
}

async function unseal(value: string, secret: string): Promise<unknown> {
  const [ivRaw, cipherRaw] = value.split(".");
  if (!ivRaw || !cipherRaw) throw new Error("invalid sealed value");

  const key = await importKey(secret);
  const iv = base64UrlDecode(ivRaw);
  const cipher = base64UrlDecode(cipherRaw);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    cipher as BufferSource,
  );

  return JSON.parse(new TextDecoder().decode(plain));
}

async function importKey(secret: string): Promise<CryptoKey> {
  const bytes = new TextEncoder().encode(secret);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return crypto.subtle.importKey(
    "raw",
    digest,
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}

function base64UrlEncode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(
    Math.ceil(value.length / 4) * 4,
    "=",
  );
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

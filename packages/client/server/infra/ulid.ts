// Crockford base32 ULID generator. The first 10 characters encode the 48-bit
// millisecond timestamp - the same layout `application/revolt.ts` `idTimestamp`
// decodes - so ids sort lexically by creation time.

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function encodeTime(ms: number): string {
  let t = Math.floor(ms);
  let out = "";
  for (let i = 0; i < 10; i++) {
    out = ALPHABET[t % 32] + out;
    t = Math.floor(t / 32);
  }
  return out;
}

function encodeRandom(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (const b of bytes) out += ALPHABET[b % 32];
  return out;
}

export function ulid(timeMs: number = Date.now()): string {
  return encodeTime(timeMs) + encodeRandom(16);
}

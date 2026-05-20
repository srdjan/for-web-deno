// Crockford base32 ULID generator. The first 10 characters encode the 48-bit
// millisecond timestamp - the same layout `application/revolt.ts` `idTimestamp`
// decodes - so ids sort lexically by creation time.
//
// Generation is monotonic: ids minted within the same millisecond increment
// the random component instead of re-rolling it, so messages posted in the
// same millisecond keep their insertion order under a lexical KV range walk.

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

// Adds 1 to a Crockford-base32 string, right to left. On overflow (every
// character at max - astronomically unlikely) it re-rolls fresh randomness.
function incrementRandom(value: string): string {
  const chars = value.split("");
  for (let i = chars.length - 1; i >= 0; i--) {
    const idx = ALPHABET.indexOf(chars[i]);
    if (idx < ALPHABET.length - 1) {
      chars[i] = ALPHABET[idx + 1];
      return chars.join("");
    }
    chars[i] = ALPHABET[0];
  }
  return encodeRandom(value.length);
}

let lastTime = -1;
let lastRandom = "";

export function ulid(timeMs: number = Date.now()): string {
  const t = Math.floor(timeMs);
  if (t === lastTime) {
    lastRandom = incrementRandom(lastRandom);
  } else {
    lastTime = t;
    lastRandom = encodeRandom(16);
  }
  return encodeTime(t) + lastRandom;
}

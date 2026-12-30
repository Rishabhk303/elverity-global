import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derive = (password: string, salt: Buffer, N: number, r: number, p: number) =>
  new Promise<Buffer>((ok, fail) => scrypt(password, salt, 64, { N, r, p, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? fail(e) : ok(k))));

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, N, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"), +N, +r, +p);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Spends the same time as a real check, so response time doesn't reveal which emails exist. */
export const burnPasswordCheck = async (password: string) => void (await derive(password, randomBytes(16), 32768, 8, 1));

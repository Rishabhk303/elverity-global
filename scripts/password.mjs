import { randomBytes, scryptSync } from "node:crypto";
// Same format as src/lib/password.ts: scrypt$N$r$p$salt$hash
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });
  return `scrypt$32768$8$1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

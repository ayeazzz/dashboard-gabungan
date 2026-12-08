import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const parameters = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const digest = await scryptAsync(password, salt, 64, parameters);
  return `scrypt$32768$8$3$${salt}$${digest.toString("hex")}`;
}

/** @param {string} password @param {string | null | undefined} storedHash */
export async function verifyPassword(password, storedHash) {
  const match = storedHash?.match(/^scrypt\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{128})$/);
  // Do the same amount of work for an unknown username.
  const digest = await scryptAsync(password, match?.[1] ?? "0".repeat(32), 64, parameters);
  return match ? timingSafeEqual(digest, Buffer.from(match[2], "hex")) : false;
}

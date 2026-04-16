import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const HASH_ENCODING = "hex";
const KEY_LENGTH = 64;
const PASSWORD_PREFIX = "scrypt";

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString(HASH_ENCODING);
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;

  return `${PASSWORD_PREFIX}$${salt}$${derivedKey.toString(HASH_ENCODING)}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [prefix, salt, key] = storedHash.split("$");

  if (prefix !== PASSWORD_PREFIX || !salt || !key) {
    return false;
  }

  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  const storedKey = Buffer.from(key, HASH_ENCODING);

  if (storedKey.length !== derivedKey.length) {
    return false;
  }

  return timingSafeEqual(storedKey, derivedKey);
}


import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEYLEN = 64;
const FORMAT = 'scrypt';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, KEYLEN).toString('hex');
  return `${FORMAT}$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [format, salt, expected] = stored.split('$');
  if (format !== FORMAT || !salt || !expected) return false;
  const actual = scryptSync(password, salt, KEYLEN);
  const expectedBuf = Buffer.from(expected, 'hex');
  return actual.length === expectedBuf.length && timingSafeEqual(actual, expectedBuf);
}

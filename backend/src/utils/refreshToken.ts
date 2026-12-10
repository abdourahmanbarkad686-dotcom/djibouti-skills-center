import crypto from 'crypto';

const REFRESH_TOKEN_BYTES = 48;

/**
 * Generate a cryptographically secure opaque refresh token (raw string).
 * The raw token is sent to the client in an HttpOnly cookie.
 * Only the hash is stored in the database.
 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
}

/**
 * Hash a refresh token for safe storage. SHA-256 is fine here
 * (unlike for passwords) because the input is 48 random bytes = 384 bits
 * of entropy. Brute-forcing that is mathematically infeasible.
 */
export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a UUID for the token family. All refresh tokens issued from
 * the same login session share this ID, allowing us to revoke the whole
 * chain at once if a stolen token is used.
 */
export function generateFamilyId(): string {
  return crypto.randomUUID();
}
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { UserRole } from '@belleza-ya/shared';

export interface AuthTokenPayload {
  readonly userId: string;
  readonly tenantId: string;
  readonly tenantSlug: string;
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
  readonly exp: number;
}

const VALID_ROLES = new Set<string>(Object.values(UserRole));
const SCRYPT_KEYLEN = 64;
const DEFAULT_TTL_SECONDS = 43_200;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex || expectedHex.length !== SCRYPT_KEYLEN * 2) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = scryptSync(password, salt, SCRYPT_KEYLEN);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

function encodeBase64Url(raw: string | Buffer): string {
  return Buffer.from(raw).toString('base64url');
}

function signHmacSha256(signingInput: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(signingInput).digest();
}

export function signAuthToken(
  claims: Omit<AuthTokenPayload, 'exp'>,
  secret: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: AuthTokenPayload = {
    ...claims,
    exp: nowSeconds + ttlSeconds,
  };
  const body = encodeBase64Url(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const signature = encodeBase64Url(signHmacSha256(signingInput, secret));
  return `${signingInput}.${signature}`;
}

function isValidTokenPayload(value: unknown): value is AuthTokenPayload {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.userId === 'string' &&
    typeof obj.tenantId === 'string' &&
    typeof obj.tenantSlug === 'string' &&
    typeof obj.role === 'string' &&
    VALID_ROLES.has(obj.role) &&
    typeof obj.canAcceptAppointments === 'boolean' &&
    typeof obj.exp === 'number' &&
    Number.isFinite(obj.exp)
  );
}

export function verifyAuthToken(
  token: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): AuthTokenPayload | null {
  const segments = token.split('.');
  if (segments.length !== 3) return null;
  const headerB64 = segments[0];
  const payloadB64 = segments[1];
  const sigB64 = segments[2];
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;

    const expectedSig = signHmacSha256(`${headerB64}.${payloadB64}`, secret);
    const actualSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== actualSig.length || !timingSafeEqual(expectedSig, actualSig)) {
      return null;
    }

    const decoded: unknown = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!isValidTokenPayload(decoded)) return null;
    if (decoded.exp <= nowSeconds) return null;
    return decoded;
  } catch {
    return null;
  }
}

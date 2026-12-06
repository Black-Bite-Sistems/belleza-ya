import { randomBytes } from 'node:crypto';

export interface ApiRuntimeConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly corsOrigin: string;
  readonly rateLimitWindowMs: number;
  readonly rateLimitMaxMutations: number;
  readonly defaultLoyaltyThreshold: number;
  readonly jwtSecret: string;
  readonly jwtTtlSeconds: number;
  readonly databaseUrl: string | null;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseJwtTtlSeconds(raw: string | undefined, fallbackSeconds: number): number {
  if (!raw) return fallbackSeconds;
  const match = /^(\d+)([smhd])?$/i.exec(raw.trim());
  if (!match) return fallbackSeconds;
  const value = Number.parseInt(match[1] ?? '', 10);
  if (!Number.isFinite(value) || value <= 0) return fallbackSeconds;
  const unit = (match[2] ?? 's').toLowerCase();
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (multipliers[unit] ?? 1);
}

function resolveJwtSecret(env: NodeJS.ProcessEnv, nodeEnv: string): string {
  const configured = env.JWT_SECRET?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return randomBytes(32).toString('hex');
}

/**
 * Loads runtime configuration strictly from environment variables with safe dev/test defaults.
 */
export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiRuntimeConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const dbUrl = env.DATABASE_URL?.trim();
  return {
    nodeEnv,
    port: parsePositiveInt(env.PORT, 4000),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    rateLimitWindowMs: parsePositiveInt(env.RATE_LIMIT_WINDOW_MS, 60_000),
    rateLimitMaxMutations: parsePositiveInt(env.RATE_LIMIT_MAX_MUTATIONS, 20),
    defaultLoyaltyThreshold: parsePositiveInt(env.LOYALTY_STAMPS_THRESHOLD, 5),
    jwtSecret: resolveJwtSecret(env, nodeEnv),
    jwtTtlSeconds: parseJwtTtlSeconds(env.JWT_EXPIRES_IN, 43_200),
    databaseUrl: dbUrl && dbUrl.length > 0 ? dbUrl : null,
  };
}

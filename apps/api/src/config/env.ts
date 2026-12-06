export interface ApiRuntimeConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly corsOrigin: string;
  readonly rateLimitWindowMs: number;
  readonly rateLimitMaxMutations: number;
  readonly defaultLoyaltyThreshold: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Loads runtime configuration strictly from environment variables with safe dev defaults.
 */
export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiRuntimeConfig {
  return {
    nodeEnv: env.NODE_ENV ?? 'development',
    port: parsePositiveInt(env.PORT, 4000),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    rateLimitWindowMs: parsePositiveInt(env.RATE_LIMIT_WINDOW_MS, 60_000),
    rateLimitMaxMutations: parsePositiveInt(env.RATE_LIMIT_MAX_MUTATIONS, 20),
    defaultLoyaltyThreshold: parsePositiveInt(env.LOYALTY_STAMPS_THRESHOLD, 5),
  };
}

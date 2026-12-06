import type { NextFunction, Request, Response } from 'express';

const BLOCKED_SCANNER_PATTERN = /\b(sqlmap|nikto|masscan|wpscan)\b/i;
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function applySecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}

export function blockScannerAgents(req: Request, res: Response, next: NextFunction): void {
  const userAgent = req.get('user-agent') ?? '';
  if (BLOCKED_SCANNER_PATTERN.test(userAgent)) {
    res.status(403).json({ error: 'Forbidden client signature' });
    return;
  }
  if (MUTATION_METHODS.has(req.method) && userAgent.trim().length === 0) {
    res.status(400).json({ error: 'User-Agent header is required on mutations' });
    return;
  }
  next();
}

export function rejectHoneypotPayload(req: Request, res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    const trap = (req.body as Record<string, unknown>)._hp_website;
    if (typeof trap === 'string' && trap.trim().length > 0) {
      res.status(400).json({ error: 'Invalid booking payload' });
      return;
    }
  }
  next();
}

export function createIpRateLimiter(windowMs: number, maxHits: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (!MUTATION_METHODS.has(req.method)) {
      next();
      return;
    }
    const key = req.ip || 'unknown';
    const now = Date.now();
    const entry = buckets.get(key);

    if (!entry || now >= entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (entry.count >= maxHits) {
      res.status(429).json({ error: 'Too many requests, please retry later' });
      return;
    }
    entry.count += 1;
    next();
  };
}

import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@belleza-ya/shared';
import { verifyAuthToken, type AuthTokenPayload } from '../../domain/auth.js';
import { StoreError } from '../../domain/errors.js';

export function createRequireAuth(jwtSecret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    const token = match?.[1]?.trim();
    if (!token) {
      res.status(401).json({ error: 'Missing Bearer authentication token' });
      return;
    }
    const payload = verifyAuthToken(token, jwtSecret);
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired authentication token' });
      return;
    }
    res.locals.auth = payload;
    next();
  };
}

export function requireRole(...allowedRoles: readonly UserRole[]) {
  const allowed = new Set<UserRole>(allowedRoles);
  return (_req: Request, res: Response, next: NextFunction): void => {
    const auth = res.locals.auth as AuthTokenPayload | undefined;
    if (!auth) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowed.has(auth.role)) {
      res.status(403).json({ error: 'Forbidden for current user role' });
      return;
    }
    next();
  };
}

export function getAuthContext(res: Response): AuthTokenPayload {
  const auth = res.locals.auth as AuthTokenPayload | undefined;
  if (!auth) {
    throw new StoreError(401, 'Authentication required');
  }
  return auth;
}

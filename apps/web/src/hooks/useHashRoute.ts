import { useCallback, useEffect, useRef, useState } from 'react';

export type AppView = 'landing' | 'client' | 'barber';

export interface HashRouteState {
  readonly view: AppView;
  readonly tenantSlug: string | null;
  readonly anchor: string | null;
  readonly rawHash: string;
}

const SLUG_PATTERN = /^[a-z0-9-]+$/i;

export function parseHashRoute(hash: string): HashRouteState {
  const clean = hash.trim();
  if (clean === '#/reservar' || clean === '#/reservar/') {
    return { view: 'client', tenantSlug: null, anchor: null, rawHash: clean };
  }
  if (clean.startsWith('#/b/')) {
    const candidate = clean.slice(4).split(/[/?#]/)[0] ?? '';
    const tenantSlug = SLUG_PATTERN.test(candidate) ? candidate.toLowerCase() : null;
    return { view: 'client', tenantSlug, anchor: null, rawHash: clean };
  }
  if (clean === '#/barbero' || clean === '#/barbero/') {
    return { view: 'barber', tenantSlug: null, anchor: null, rawHash: clean };
  }
  if (!clean || clean === '#' || clean === '#/') {
    return { view: 'landing', tenantSlug: null, anchor: null, rawHash: clean || '#/' };
  }
  const anchor = clean.startsWith('#') && !clean.startsWith('#/') ? clean.slice(1) : null;
  return { view: 'landing', tenantSlug: null, anchor, rawHash: clean };
}

export function navigateToHash(hash: string): void {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
    return;
  }
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useHashRoute(): {
  route: HashRouteState;
  navigate: (hash: string) => void;
} {
  const [route, setRoute] = useState<HashRouteState>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '#/'),
  );
  const mountedRef = useRef(false);

  useEffect(() => {
    const sync = (): void => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (route.view !== 'landing' || !route.anchor) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const targetId = route.anchor;
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [route]);

  const navigate = useCallback((hash: string) => navigateToHash(hash), []);
  return { route, navigate };
}

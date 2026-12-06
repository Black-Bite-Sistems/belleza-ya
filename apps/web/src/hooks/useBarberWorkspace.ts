import { useCallback, useEffect, useState } from 'react';
import { UserRole, type AuthSessionDto, type TenantPublicSummary } from '@belleza-ya/shared';
import { apiClient } from '../services/api-client.js';
import type { BarberWorkspaceData, DataSourceMode } from '../types/app.js';

const SESSION_KEY = 'belleza_ya_barber_session_v1';

function loadSavedSession(): AuthSessionDto | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSessionDto) : null;
  } catch {
    return null;
  }
}

export function useBarberWorkspace() {
  const [tenants, setTenants] = useState<readonly TenantPublicSummary[]>([]);
  const [session, setSession] = useState<AuthSessionDto | null>(loadSavedSession);
  const [workspace, setWorkspace] = useState<BarberWorkspaceData | null>(null);
  const [mode, setMode] = useState<DataSourceMode>(() => apiClient.getSourceMode());

  useEffect(() => {
    apiClient.listTenants().then((list) => {
      setTenants(list);
      setMode(apiClient.getSourceMode());
    }).catch(() => { /* handled via fallback */ });
  }, []);

  const refreshWorkspace = useCallback(async (auth: AuthSessionDto) => {
    const staffFilter = auth.user.role === UserRole.OWNER ? undefined : auth.user.id;
    const data = await apiClient.getWorkspace(auth, staffFilter);
    setWorkspace(data);
    setMode(apiClient.getSourceMode());
  }, []);

  useEffect(() => {
    if (!session) {
      setWorkspace(null);
      return;
    }
    void refreshWorkspace(session);
    return apiClient.subscribe(() => {
      void refreshWorkspace(session);
    });
  }, [session, refreshWorkspace]);

  const authenticate = (next: AuthSessionDto): void => {
    setSession(next);
    try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const logout = (): void => {
    setSession(null);
    setWorkspace(null);
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  };

  return { tenants, session, workspace, mode, authenticate, logout };
}

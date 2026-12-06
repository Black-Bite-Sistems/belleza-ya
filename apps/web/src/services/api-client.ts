import type {
  AppointmentDto,
  AuthSessionDto,
  BarberRosterDto,
  CatalogItemDto,
  DailyCashSummaryDto,
  LoyaltyState,
  StaffBlockDto,
  TenantPublicSummary,
  TimeSlotDto,
} from '@belleza-ya/shared';
import type {
  BarberWorkspaceData,
  BookingInput,
  BookingReceipt,
  ChairBlockInput,
  CheckoutInput,
  DataSourceMode,
  LoginInput,
  RosterUpdateInput,
  StatusUpdateInput,
  TenantBootstrapData,
} from '../types/app.js';
import { addMinutesIso, getTodayDateKey, toLocalIso } from './format.js';
import { previewStore, resetPreviewState, subscribePreview } from './preview-store.js';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
let activeMode: DataSourceMode = 'preview';
const modeListeners = new Set<() => void>();

function setMode(next: DataSourceMode): void {
  if (activeMode === next) return;
  activeMode = next;
  modeListeners.forEach((fn) => fn());
}

function notifyListeners(): void {
  modeListeners.forEach((fn) => fn());
}

async function fetchApiJson<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  if (!API_BASE) throw new Error('NO_API_URL');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init?.headers) Object.assign(headers, init.headers);
    const res = await fetch(`${API_BASE}${path}`, { ...init, headers, signal: controller.signal });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? `HTTP_${res.status}`);
    }
    setMode('api');
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function withFallback<T>(apiCall: () => Promise<T>, previewCall: () => T): Promise<T> {
  if (!API_BASE) {
    setMode('preview');
    return previewCall();
  }
  try {
    return await apiCall();
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const networkFailure =
      msg === 'NO_API_URL' ||
      err instanceof TypeError ||
      (err instanceof DOMException && err.name === 'AbortError');
    if (networkFailure) {
      setMode('preview');
      return previewCall();
    }
    throw err;
  }
}

interface ApiDashboardResponse {
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly products: readonly CatalogItemDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
}

export const apiClient = {
  getSourceMode: (): DataSourceMode => activeMode,
  subscribe(listener: () => void): () => void {
    modeListeners.add(listener);
    const unsubPreview = subscribePreview(listener);
    return () => {
      modeListeners.delete(listener);
      unsubPreview();
    };
  },
  resetDemo(): void {
    resetPreviewState();
  },
  async listTenants(): Promise<readonly TenantPublicSummary[]> {
    return withFallback(
      async () => (await fetchApiJson<{ tenants: TenantPublicSummary[] }>('/api/v1/tenants')).tenants,
      () => previewStore.listTenants(),
    );
  },
  async getTenantBootstrap(slug: string, workDate: string): Promise<TenantBootstrapData> {
    return withFallback(async () => {
      const res = await fetchApiJson<{
        tenant: TenantPublicSummary;
        barbers: BarberRosterDto[];
        services: CatalogItemDto[];
        products: CatalogItemDto[];
      }>(`/api/v1/tenants/${encodeURIComponent(slug)}?date=${encodeURIComponent(workDate)}`);
      return { tenant: res.tenant, roster: res.barbers, services: res.services, products: res.products };
    }, () => previewStore.getTenantBootstrap(slug, workDate));
  },
  async getSlots(tenantId: string, staffId: string, workDate: string, durationMinutes: number, tenantSlug = '', serviceId = ''): Promise<readonly TimeSlotDto[]> {
    return withFallback(async () => {
      const res = await fetchApiJson<{ slots: TimeSlotDto[] }>(
        `/api/v1/tenants/${encodeURIComponent(tenantSlug)}/slots?date=${encodeURIComponent(workDate)}&staffId=${encodeURIComponent(staffId)}&serviceId=${encodeURIComponent(serviceId)}`,
      );
      return res.slots;
    }, () => previewStore.getSlots(tenantId, staffId, workDate, durationMinutes));
  },
  async getLoyalty(tenantId: string, phone: string, tenantSlug = ''): Promise<LoyaltyState> {
    return withFallback(
      () => fetchApiJson<LoyaltyState>(`/api/v1/tenants/${encodeURIComponent(tenantSlug)}/loyalty?phone=${encodeURIComponent(phone)}`),
      () => previewStore.getLoyalty(tenantId, phone),
    );
  },
  async createBooking(input: BookingInput): Promise<BookingReceipt> {
    return withFallback(async () => {
      const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      const res = await fetchApiJson<{ appointment: AppointmentDto; loyalty: LoyaltyState }>(
        `/api/v1/tenants/${encodeURIComponent(input.tenantSlug)}/appointments`,
        { method: 'POST', headers: { 'X-Idempotency-Key': idempotencyKey }, body: JSON.stringify(input) },
      );
      const bootstrap = await fetchApiJson<{ tenant: TenantPublicSummary }>(`/api/v1/tenants/${encodeURIComponent(input.tenantSlug)}`);
      notifyListeners();
      return { appointment: res.appointment, loyalty: res.loyalty, tenantName: bootstrap.tenant.businessName, nequiQrPhone: bootstrap.tenant.nequiQrPhone };
    }, () => previewStore.createBooking(input));
  },
  async login(input: LoginInput): Promise<AuthSessionDto> {
    return withFallback(
      () => fetchApiJson<AuthSessionDto>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(input) }),
      () => previewStore.login(input),
    );
  },
  async getWorkspace(session: AuthSessionDto, staffFilterId?: string): Promise<BarberWorkspaceData> {
    return withFallback(async () => {
      const res = await fetchApiJson<ApiDashboardResponse>(`/api/v1/barber/dashboard?date=${encodeURIComponent(getTodayDateKey())}`, undefined, session.token);
      return { tenant: res.tenant, roster: res.barbers, products: res.products, appointments: res.appointments, blocks: res.blocks, cashSummary: res.cashSummary, loyaltyByPhone: res.loyaltyByPhone };
    }, () => previewStore.getWorkspace(session.user.tenantId, staffFilterId));
  },
  async updateDailyRoster(session: AuthSessionDto, input: RosterUpdateInput): Promise<void> {
    await withFallback(async () => {
      await fetchApiJson('/api/v1/barber/roster', { method: 'PUT', body: JSON.stringify(input) }, session.token);
      notifyListeners();
    }, () => previewStore.updateDailyRoster(input));
  },
  async createChairBlock(session: AuthSessionDto, input: ChairBlockInput): Promise<StaffBlockDto> {
    return withFallback(async () => {
      const startIso = toLocalIso(input.workDate, input.startTime);
      const endIso = addMinutesIso(startIso, input.durationMinutes);
      const res = await fetchApiJson<StaffBlockDto>('/api/v1/barber/blocks', { method: 'POST', body: JSON.stringify({ staffId: input.staffId, startIso, endIso, reason: input.reason, notes: input.notes }) }, session.token);
      notifyListeners();
      return res;
    }, () => previewStore.createChairBlock(input));
  },
  async deleteChairBlock(session: AuthSessionDto, blockId: string): Promise<void> {
    await withFallback(async () => {
      await fetchApiJson(`/api/v1/barber/blocks/${encodeURIComponent(blockId)}`, { method: 'DELETE' }, session.token);
      notifyListeners();
    }, () => previewStore.deleteChairBlock(blockId));
  },
  async updateAppointmentStatus(session: AuthSessionDto, input: StatusUpdateInput): Promise<void> {
    await withFallback(async () => {
      await fetchApiJson(`/api/v1/barber/appointments/${encodeURIComponent(input.appointmentId)}/status`, { method: 'PATCH', body: JSON.stringify({ status: input.status }) }, session.token);
      notifyListeners();
    }, () => previewStore.updateAppointmentStatus(input));
  },
  async checkoutAppointment(session: AuthSessionDto, input: CheckoutInput): Promise<AppointmentDto> {
    return withFallback(async () => {
      const extraProductIds = input.extraProducts.flatMap((line) => Array.from({ length: line.quantity }, () => line.catalogItemId));
      const res = await fetchApiJson<{ appointment: AppointmentDto }>(
        `/api/v1/barber/appointments/${encodeURIComponent(input.appointmentId)}/complete`,
        { method: 'POST', body: JSON.stringify({ extraProductIds, tipCents: input.tipCents, paymentMethod: input.paymentMethod, redeemFreeReward: input.applyFreeReward }) },
        session.token,
      );
      notifyListeners();
      return res.appointment;
    }, () => previewStore.checkoutAppointment(input));
  },
};
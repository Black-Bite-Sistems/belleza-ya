import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TenantPublicSummary, TimeSlotDto } from '@belleza-ya/shared';
import { BookingForm } from '../components/client/BookingForm.js';
import { BookingReceiptCard } from '../components/client/BookingReceiptCard.js';
import { BookingServiceAndBarber } from '../components/client/BookingServiceAndBarber.js';
import { SlotPicker } from '../components/client/SlotPicker.js';
import { TenantSelector } from '../components/client/TenantSelector.js';
import { StatusBadge } from '../components/shared/StatusBadge.js';
import { apiClient } from '../services/api-client.js';
import { getNextDays } from '../services/format.js';
import type { BookingReceipt, DataSourceMode, TenantBootstrapData } from '../types/app.js';

interface ClientBookingPageProps {
  readonly routeSlug: string | null;
  readonly onNavigate: (hash: string) => void;
}

export function ClientBookingPage({ routeSlug, onNavigate }: ClientBookingPageProps) {
  const days = useMemo(() => getNextDays(7), []);
  const [tenants, setTenants] = useState<readonly TenantPublicSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(routeSlug ?? 'barberia-la-esquina');
  const [selectedDate, setSelectedDate] = useState(days[0]?.dateKey ?? '');
  const [bootstrap, setBootstrap] = useState<TenantBootstrapData | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [slots, setSlots] = useState<readonly TimeSlotDto[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotDto | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);
  const [mode, setMode] = useState<DataSourceMode>(() => apiClient.getSourceMode());

  useEffect(() => {
    if (routeSlug) setSelectedSlug(routeSlug);
  }, [routeSlug]);

  const loadBootstrap = useCallback(async (slug: string, dateKey: string) => {
    const [allTenants, data] = await Promise.all([
      apiClient.listTenants(),
      apiClient.getTenantBootstrap(slug, dateKey),
    ]);
    setTenants(allTenants);
    setBootstrap(data);
    setMode(apiClient.getSourceMode());

    setServiceId((prev) => (data.services.some((s) => s.id === prev) ? prev : data.services[0]?.id ?? ''));
    const activeBarbers = data.roster.filter((b) => b.canAcceptAppointments && b.isWorkingToday);
    setBarberId((prev) =>
      activeBarbers.some((b) => b.id === prev) ? prev : activeBarbers[0]?.id ?? '',
    );
  }, []);

  useEffect(() => {
    void loadBootstrap(selectedSlug, selectedDate);
    return apiClient.subscribe(() => {
      void loadBootstrap(selectedSlug, selectedDate);
    });
  }, [selectedSlug, selectedDate, loadBootstrap]);

  const selectedService = bootstrap?.services.find((s) => s.id === serviceId) ?? null;

  useEffect(() => {
    if (!bootstrap || !barberId || !selectedService) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    apiClient
      .getSlots(bootstrap.tenant.id, barberId, selectedDate, selectedService.durationMinutes ?? 30, bootstrap.tenant.slug, selectedService.id)
      .then((res) => {
        if (!active) return;
        setSlots(res);
        setSelectedSlot((prev) =>
          prev && res.some((s) => s.startIso === prev.startIso && s.available) ? prev : null,
        );
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [bootstrap, barberId, selectedDate, selectedService]);

  const handleSelectTenant = (slug: string): void => {
    setReceipt(null);
    setSelectedSlug(slug);
    onNavigate(`#/b/${slug}`);
  };

  return (
    <main id="main" tabIndex={-1} className="mx-auto min-h-screen w-full max-w-4xl space-y-6 px-4 pt-24 pb-16 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-linea pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-etiqueta text-xs tracking-widest text-neon-rojo uppercase">
            Reserva sin crear cuenta
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-crema uppercase sm:text-5xl">
            {bootstrap?.tenant.businessName ?? 'Reserva tu silla'}
          </h1>
        </div>
        <StatusBadge mode={mode} onResetDemo={() => apiClient.resetDemo()} />
      </header>

      <TenantSelector
        tenants={tenants}
        selectedSlug={bootstrap?.tenant.slug ?? selectedSlug}
        onSelectTenant={handleSelectTenant}
      />

      {receipt ? (
        <BookingReceiptCard receipt={receipt} onBookAnother={() => setReceipt(null)} />
      ) : (
        bootstrap && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-linea bg-panel p-4 sm:p-6">
              <BookingServiceAndBarber
                days={days}
                selectedDate={selectedDate}
                onSelectDate={(d) => { setSelectedDate(d); setSelectedSlot(null); }}
                services={bootstrap.services}
                selectedServiceId={serviceId}
                onSelectService={(id) => { setServiceId(id); setSelectedSlot(null); }}
                roster={bootstrap.roster}
                selectedBarberId={barberId}
                onSelectBarber={(id) => { setBarberId(id); setSelectedSlot(null); }}
              />
              <div className="mt-6 border-t border-linea pt-6">
                <SlotPicker
                  slots={slots}
                  selectedStartIso={selectedSlot?.startIso ?? ''}
                  onSelectSlot={setSelectedSlot}
                  loading={loadingSlots}
                />
              </div>
            </section>

            <BookingForm
              tenant={bootstrap.tenant}
              serviceId={serviceId}
              serviceName={selectedService?.name ?? ''}
              servicePriceCents={selectedService?.salePriceCents ?? 0}
              staffId={barberId}
              selectedSlot={selectedSlot}
              onSuccess={(res) => setReceipt(res)}
            />
          </div>
        )
      )}
    </main>
  );
}

import type { TenantPublicSummary } from '@belleza-ya/shared';

interface TenantSelectorProps {
  readonly tenants: readonly TenantPublicSummary[];
  readonly selectedSlug: string;
  readonly onSelectTenant: (slug: string) => void;
}

export function TenantSelector({ tenants, selectedSlug, onSelectTenant }: TenantSelectorProps) {
  return (
    <section className="rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Elegir barbería">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
          Enlace multi-tenant · Barbería
        </span>
        <span className="font-etiqueta text-xs text-suave">
          #/b/{selectedSlug}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {tenants.map((tenant) => {
          const active = tenant.slug === selectedSlug;
          return (
            <button
              key={tenant.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectTenant(tenant.slug)}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-between gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                active
                  ? 'border-acento bg-acento/15 text-crema'
                  : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte hover:text-crema'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <strong className="font-display text-2xl leading-none tracking-wide uppercase">
                  {tenant.businessName}
                </strong>
                <span
                  className={`rounded-full px-2 py-0.5 font-etiqueta text-[11px] uppercase ${
                    tenant.acceptsWompi
                      ? 'bg-neon-azul/15 text-neon-azul'
                      : 'bg-panel text-suave'
                  }`}
                >
                  {tenant.acceptsWompi ? 'Efectivo · Nequi · Wompi' : 'Efectivo · Nequi'}
                </span>
              </div>
              <span className="text-xs text-suave">
                {tenant.openDaysLabel} · {tenant.hoursLabel}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

import { UserRole, type AuthSessionUser, type CatalogItemDto, type DailyCashSummaryDto } from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface CashSummaryPanelProps {
  readonly user: AuthSessionUser;
  readonly summary: DailyCashSummaryDto;
  readonly products: readonly CatalogItemDto[];
}

export function CashSummaryPanel({ user, summary, products }: CashSummaryPanelProps) {
  const isOwner = user.role === UserRole.OWNER;
  const rows = isOwner
    ? summary.byBarber
    : summary.byBarber.filter((r) => r.staffId === user.id);
  const myRow = rows[0];
  const lowStock = products.filter((p) => p.lowStockAlert || p.stockQuantity <= 3);

  const cashCards = isOwner
    ? [
        { label: 'Efectivo', value: summary.cashCents },
        { label: 'Wompi', value: summary.wompiCents },
        { label: 'Nequi negocio', value: summary.nequiBusinessCents },
        { label: 'Nequi personal', value: summary.nequiStaffCents },
        { label: 'Propinas', value: summary.tipsCents },
        { label: 'Total caja', value: summary.totalCents, highlight: true },
      ]
    : [
        { label: 'Comisión servicios', value: myRow?.servicesCommissionCents ?? 0 },
        { label: 'Comisión productos', value: myRow?.productsCommissionCents ?? 0 },
        { label: '− Nequi personal', value: myRow?.collectedPersonalNequiCents ?? 0 },
        { label: 'Neto a recibir', value: myRow?.netPayoutCents ?? 0, highlight: true },
      ];

  return (
    <section className="space-y-5 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Caja y comisiones">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
            {isOwner ? 'Cuadre completo · Solo dueño' : 'Tu liquidación de hoy'}
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
            {isOwner ? 'Caja y liquidación por barbero' : 'Tus comisiones de hoy'}
          </h2>
        </div>
        <span className="font-etiqueta text-xs text-suave">{summary.date}</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {cashCards.map((c) => (
          <div
            key={c.label}
            className={`rounded-xl border p-3.5 ${
              c.highlight ? 'border-acento bg-acento/15' : 'border-linea bg-panel-2'
            }`}
          >
            <p className="font-etiqueta text-[11px] text-suave uppercase">{c.label}</p>
            <p className={`mt-1 font-display text-2xl sm:text-3xl ${c.highlight ? 'text-acento' : 'text-crema'}`}>
              {formatCop(c.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-linea">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-linea bg-panel-2 font-etiqueta text-[11px] text-suave uppercase">
              <th className="px-3.5 py-2.5">Barbero</th>
              <th className="px-3 py-2.5">Cortes</th>
              <th className="px-3 py-2.5">Servicios</th>
              <th className="px-3 py-2.5">Productos</th>
              <th className="px-3 py-2.5">− Nequi personal</th>
              <th className="px-3.5 py-2.5 text-right">Neto</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.staffId} className="border-b border-linea/60 last:border-b-0">
                <td className="px-3.5 py-3 font-semibold text-crema">{row.staffName}</td>
                <td className="px-3 py-3 font-etiqueta text-xs text-suave">{row.completedCount}</td>
                <td className="px-3 py-3 font-etiqueta text-xs text-crema">{formatCop(row.servicesCommissionCents)}</td>
                <td className="px-3 py-3 font-etiqueta text-xs text-crema">{formatCop(row.productsCommissionCents)}</td>
                <td className="px-3 py-3 font-etiqueta text-xs text-neon-rojo">
                  {row.collectedPersonalNequiCents > 0 ? `−${formatCop(row.collectedPersonalNequiCents)}` : '$0'}
                </td>
                <td className="px-3.5 py-3 text-right font-etiqueta text-sm font-bold text-acento">
                  {formatCop(row.netPayoutCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isOwner && (
        <div className="space-y-2 rounded-xl border border-linea bg-panel-2 p-4">
          <p className="font-etiqueta text-xs tracking-wider text-neon-rojo uppercase">
            Alertas de inventario bajo
          </p>
          {lowStock.length === 0 ? (
            <p className="text-sm text-suave">Todos los productos tienen buen stock hoy.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {lowStock.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-neon-rojo/60 bg-neon-rojo/15 px-3 py-1.5 font-etiqueta text-xs text-crema"
                >
                  {item.name}: <strong>{item.stockQuantity} und</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

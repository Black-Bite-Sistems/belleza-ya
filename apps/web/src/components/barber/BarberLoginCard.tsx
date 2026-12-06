import { useState, type FormEvent } from 'react';
import type { AuthSessionDto, TenantPublicSummary } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import { DEMO_CREDENTIALS } from '../../services/preview-seed.js';

interface BarberLoginCardProps {
  readonly tenants: readonly TenantPublicSummary[];
  readonly onAuthenticated: (session: AuthSessionDto) => void;
}

export function BarberLoginCard({ tenants, onAuthenticated }: BarberLoginCardProps) {
  const [tenantSlug, setTenantSlug] = useState(tenants[0]?.slug ?? 'barberia-la-esquina');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await apiClient.login({ tenantSlug, email, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-linea bg-panel p-5 sm:p-7">
      <div>
        <span className="font-etiqueta text-xs tracking-widest text-neon-rojo uppercase">
          Acceso equipo · Multi-tenant
        </span>
        <h2 className="mt-1 font-display text-3xl text-crema uppercase">
          Entra a tu barbería
        </h2>
        <p className="mt-1 text-sm text-suave">
          El dueño gestiona quién motila hoy, caja completa y comisiones; cada ayudante ve su silla y lo suyo.
        </p>
      </div>

      <div className="space-y-2 rounded-xl border border-acento/40 bg-acento/10 p-3.5">
        <p className="font-etiqueta text-[11px] tracking-wider text-acento uppercase">
          Accesos rápidos de muestra (rellenan el formulario)
        </p>
        <div className="flex flex-wrap gap-2">
          {DEMO_CREDENTIALS.map((hint) => (
            <button
              key={hint.email}
              type="button"
              onClick={() => {
                setTenantSlug(hint.tenantSlug);
                setEmail(hint.email);
                setPassword(hint.password);
                setError(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-xl border border-acento/60 bg-canvas/80 px-3 py-1.5 text-left font-etiqueta text-xs text-crema transition-colors hover:bg-acento hover:text-tinta"
            >
              {hint.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Barbería</span>
          <select
            value={tenantSlug}
            onChange={(e) => setTenantSlug(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas/70 px-3.5 text-base text-crema"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.businessName}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Correo</span>
          <input
            type="email"
            autoComplete="email"
            required
            placeholder="andres@laesquina.co"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas/70 px-3.5 text-base text-crema placeholder:text-suave/50"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas/70 px-3.5 text-base text-crema placeholder:text-suave/50"
          />
        </label>

        {error && (
          <p className="rounded-xl border border-neon-rojo bg-neon-rojo/15 p-3 text-sm text-crema" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-6 font-display text-2xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60"
        >
          {loading ? 'Verificando...' : 'Entrar al panel'}
        </button>
      </form>
    </div>
  );
}

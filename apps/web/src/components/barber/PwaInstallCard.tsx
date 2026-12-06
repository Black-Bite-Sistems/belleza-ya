import { usePwaInstall } from '../../hooks/usePwaInstall.js';

export function PwaInstallCard() {
  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();

  return (
    <section
      className="flex flex-col gap-3 rounded-2xl border border-linea bg-panel p-4 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Instalación móvil y APK"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
            App móvil · PWA Android
          </span>
          {isInstalled && (
            <span className="rounded-full bg-acento/15 px-2.5 py-0.5 font-etiqueta text-[11px] text-acento uppercase">
              Instalada
            </span>
          )}
        </div>
        <p className="text-sm text-crema">
          Instala Belleza-Ya directo desde Android Chrome sin pasar por Play Store.
        </p>
        <p className="text-xs text-suave">
          {isIos
            ? 'En iPhone/iPad: toca Compartir → "Agregar a inicio". Además el bundle queda listo para empaquetar en APK nativo con Capacitor.'
            : 'Usa shell offline con ícono propio y está estructurada con rutas hash y BASE_URL relativo para compilar APK firmado con Capacitor cuando lo necesites.'}
        </p>
      </div>

      {canInstall && (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-neon-azul px-4 font-display text-xl tracking-wide text-tinta uppercase transition-colors hover:bg-crema"
        >
          Instalar en Android
        </button>
      )}
    </section>
  );
}

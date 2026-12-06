import { useState } from 'react';

interface NequiQrPreviewProps {
  readonly phone: string | null;
  readonly businessName: string;
}

export function NequiQrPreview({ phone, businessName }: NequiQrPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone.replace(/\s+/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neon-azul/50 bg-neon-azul/10 p-4 sm:flex-row sm:items-center">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-crema p-2 text-canvas">
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
          <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <rect x="5" y="5" width="4" height="4" fill="currentColor" />
          <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <rect x="27" y="5" width="4" height="4" fill="currentColor" />
          <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <rect x="5" y="27" width="4" height="4" fill="currentColor" />
          <path d="M16 4h4v4h-4zm0 8h4v4h-4zm-4 4h4v4h-4zm8 0h4v4h-4zm4 4h8v4h-8zm-8 4h4v8h-4zm8 4h4v6h-4zm4-4h6v4h-6z" fill="currentColor" />
        </svg>
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-etiqueta text-xs tracking-wider text-neon-azul uppercase">
          Nequi · {businessName}
        </p>
        <p className="text-base font-semibold text-crema">
          {phone ?? 'Solicita el QR en caja'}
        </p>
        <p className="text-xs text-suave">
          Escanea o transfiere al Nequi del local; el barbero confirma el pago al atenderte.
        </p>
      </div>
      {phone && (
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-neon-azul/60 bg-canvas/80 px-3.5 font-etiqueta text-xs text-crema uppercase transition-colors hover:bg-neon-azul/20"
        >
          {copied ? 'Copiado' : 'Copiar Nequi'}
        </button>
      )}
    </div>
  );
}

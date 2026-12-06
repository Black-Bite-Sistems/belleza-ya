// Tarjeta de fidelidad de muestra: cada toque pone un sello; con los seis, «Corte gratis.». Un toque más la vacía.
import { useState } from 'react';

const SELLOS = 6;

export function TarjetaFidelidad() {
  const [puestos, setPuestos] = useState(0);
  const llena = puestos >= SELLOS;
  return (
    <button
      className={`tarjeta${llena ? ' llena' : ''}`}
      type="button"
      aria-describedby="tarjetaEstado"
      onClick={() => setPuestos((n) => (n >= SELLOS ? 0 : n + 1))}
    >
      <span className="sellos" aria-hidden="true">
        {Array.from({ length: SELLOS }, (_, i) => (
          <i key={i} className={i < puestos ? 'puesto' : undefined}></i>
        ))}
      </span>
      <span className="tarjeta-txt" id="tarjetaEstado" aria-live="polite">
        {llena ? 'Corte gratis.' : 'Toca para sellar'}
      </span>
    </button>
  );
}

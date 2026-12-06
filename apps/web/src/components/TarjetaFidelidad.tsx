// Tarjeta de fidelidad de muestra (5 + 1, docs/SPEC.md): cada toque pone un sello; con los cinco, el sexto corte
// es gratis. Un toque más la vacía.
import { useState } from 'react';

const SELLOS = 5;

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
        {llena ? 'El sexto corte es gratis.' : 'Toca para sellar'}
      </span>
    </button>
  );
}

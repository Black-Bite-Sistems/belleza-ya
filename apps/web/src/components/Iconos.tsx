// Íconos dibujados a mano (trazo de 2 px), decorativos: siempre aria-hidden.
export function Flecha() {
  return (
    <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9h12M10 4l5 5-5 5" />
    </svg>
  );
}

export function IconoBajar() {
  return (
    <svg viewBox="0 0 16 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2v17M2 13l6 6 6-6" />
    </svg>
  );
}

/** La navaja de la marca: cachas rojas, hoja crema y el pasador amarillo. */
export function Marca() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M4 17c9 2 18 8 27 16l-4 6C19 32 11 27 2 24z" fill="#FF3B46" />
      <path d="M27 34l12-23 7 3-11 24z" fill="#F6EEE6" />
      <circle cx="30" cy="35" r="2.6" fill="#FFD21F" />
    </svg>
  );
}

export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

export const smoothstep = (p: number, e0: number, e1: number): number => {
  const t = clamp((p - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Generador con semilla: los desplazamientos «aleatorios» de las letras salen iguales en cada carga. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export const MOVIMIENTO_REDUCIDO = '(prefers-reduced-motion: reduce)';

/** Ruta de un archivo de public/ respetando la base de GitHub Pages (/belleza-ya/). */
export const recurso = (ruta: string): string => `${import.meta.env.BASE_URL}${ruta}`;

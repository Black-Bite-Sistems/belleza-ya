import { useEffect, useRef, useState, type RefObject } from 'react';
import { MOVIMIENTO_REDUCIDO } from './util.js';

interface Afeitar {
  hecho: boolean;
  anuncio: string;
  boton: RefObject<HTMLButtonElement | null>;
}

/**
 * Mantener presionado para afeitar: el progreso sube mientras se presiona (1,7 s), baja suave si se suelta antes
 * (nunca salta a cero) y al llegar al final deja el tablero en orden. Con movimiento reducido aparece ya afeitado.
 * El progreso se escribe en --p del tablero sin pasar por el estado de React: cambia en cada cuadro.
 */
export function useAfeitar(seccion: RefObject<HTMLElement | null>, tablero: RefObject<HTMLElement | null>): Afeitar {
  const boton = useRef<HTMLButtonElement>(null);
  const [hecho, setHecho] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  const porVisitante = useRef(false);

  useEffect(() => {
    seccion.current?.classList.toggle('hecho', hecho);
  }, [hecho, seccion]);

  useEffect(() => {
    const btn = boton.current;
    const tab = tablero.current;
    if (!btn || !tab) return;
    const arco = btn.querySelector<SVGCircleElement>('.av');
    const ac = new AbortController();
    const op = { signal: ac.signal };
    let p = 0, pintado = -1, apretando = false, terminado = false, raf: number | null = null, ultimo = 0;

    const pintar = (): void => {
      if (Math.abs(p - pintado) > 0.002 || ((p === 0 || p === 1) && p !== pintado)) {
        pintado = p;
        tab.style.setProperty('--p', p.toFixed(4));
        if (arco) arco.style.strokeDashoffset = (126 * (1 - p)).toFixed(1);
      }
    };
    const terminar = (visitante: boolean): void => {
      terminado = true;
      p = 1;
      pintar();
      porVisitante.current = visitante;
      setHecho(true);
      if (visitante) setAnuncio('Y así se ve con filo. Lo mismo de siempre, pero en orden.');
    };
    const deshacer = (): void => {
      terminado = false;
      p = 0;
      pintado = -1;
      pintar();
      setHecho(false);
      setAnuncio('');
    };
    const bucle = (ahora: number): void => {
      const dt = Math.min(64, ahora - (ultimo || ahora));
      ultimo = ahora;
      p = apretando ? Math.min(1, p + dt / 1700) : Math.max(0, p - (dt / 900) * (0.3 + p));
      pintar();
      if (p >= 1 && !terminado) terminar(true);
      if (!terminado && (apretando || p > 0)) raf = requestAnimationFrame(bucle);
      else { raf = null; ultimo = 0; }
    };
    const apretar = (si: boolean): void => {
      if (terminado) return;
      apretando = si;
      btn.classList.toggle('apretado', si);
      if (raf === null) raf = requestAnimationFrame(bucle);
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      try { btn.setPointerCapture(e.pointerId); } catch { /* algunos navegadores no capturan en táctil */ }
      apretar(true);
    }, op);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) btn.addEventListener(ev, () => apretar(false), op);
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); apretar(true); } }, op);
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') apretar(false); }, op);
    btn.addEventListener('blur', () => apretar(false), op);
    btn.addEventListener('contextmenu', (e) => e.preventDefault(), op);

    // movimiento reducido, en vivo y en las dos direcciones
    const rm = window.matchMedia(MOVIMIENTO_REDUCIDO);
    if (rm.matches) terminar(false);
    rm.addEventListener('change', (e) => {
      if (e.matches && !terminado) terminar(false);
      else if (!e.matches && terminado && !porVisitante.current) deshacer();
    }, op);

    return () => {
      ac.abort();
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [tablero]);

  return { hecho, anuncio, boton };
}

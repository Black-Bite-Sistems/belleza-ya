import { useEffect, type RefObject } from 'react';
import { clamp, MOVIMIENTO_REDUCIDO } from './util.js';

/** La línea de poste de barbero de «Cómo funciona» se dibuja con el scroll (--d de 0 a 1). Solo trabaja con la
 *  sección a la vista; con movimiento reducido queda dibujada entera. */
export function useHilo(pasos: RefObject<HTMLElement | null>, hilo: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const caja = pasos.current;
    const linea = hilo.current;
    if (!caja || !linea) return;
    const rm = window.matchMedia(MOVIMIENTO_REDUCIDO);
    let visible = false, ultimo = -1, pendiente = false;
    const dibujar = (): void => {
      pendiente = false;
      const d = rm.matches ? 1 : clamp((window.innerHeight * 0.7 - caja.getBoundingClientRect().top) / caja.offsetHeight, 0, 1);
      if (Math.abs(d - ultimo) > 0.004 || ((d === 0 || d === 1) && d !== ultimo)) {
        ultimo = d;
        linea.style.setProperty('--d', d.toFixed(3));
      }
    };
    const alScroll = (): void => {
      if (!visible || pendiente) return;
      pendiente = true;
      requestAnimationFrame(dibujar);
    };
    const io = new IntersectionObserver((es) => {
      visible = es[0]?.isIntersecting ?? false;
      if (visible) dibujar();
    }, { rootMargin: '12% 0px 12% 0px' });
    io.observe(caja);
    window.addEventListener('scroll', alScroll, { passive: true });
    rm.addEventListener('change', dibujar);
    dibujar();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', alScroll);
      rm.removeEventListener('change', dibujar);
    };
  }, [pasos, hilo]);
}

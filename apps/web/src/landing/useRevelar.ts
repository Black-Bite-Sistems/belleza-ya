import { useEffect } from 'react';
import { MOVIMIENTO_REDUCIDO } from './util.js';

const SELECTOR = '.rev, .paso, .flujo, .sec';

/**
 * Entradas de la página: cada pieza recibe .in al asomarse (el CSS la hace llegar) y .listo cuando termina, para
 * retirar el retraso escalonado y que los hovers respondan al instante. Las secciones reciben .viva mientras están
 * cerca de la pantalla: sus animaciones en bucle se pausan fuera de ella, y todo se pausa con la pestaña oculta.
 */
export function useRevelar(): void {
  useEffect(() => {
    const todos = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));
    const secciones = Array.from(document.querySelectorAll<HTMLElement>('.sec'));
    const timers: number[] = [];
    const entrar = (el: HTMLElement): void => {
      el.classList.add('in');
      const i = Number.parseFloat(el.style.getPropertyValue('--i')) || 0;
      timers.push(window.setTimeout(() => el.classList.add('listo'), 1100 + i * 90));
    };
    const ioEntrar = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        entrar(e.target as HTMLElement);
        ioEntrar.unobserve(e.target);
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    // una sección alta puede no llegar nunca al 18 % visible: a ella le basta con asomarse
    const ioSeccion = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); ioSeccion.unobserve(e.target); }
    }, { threshold: 0.06 });
    const ioViva = new IntersectionObserver((es) => {
      for (const e of es) e.target.classList.toggle('viva', e.isIntersecting);
    }, { rootMargin: '12% 0px 12% 0px' });
    todos.forEach((el) => ioEntrar.observe(el));
    secciones.forEach((el) => { ioSeccion.observe(el); ioViva.observe(el); });

    // movimiento reducido (también si se activa con la página abierta): todo en su estado final
    const rm = window.matchMedia(MOVIMIENTO_REDUCIDO);
    const fijar = (): void => { if (rm.matches) todos.forEach((el) => el.classList.add('in', 'listo')); };
    fijar();
    rm.addEventListener('change', fijar);
    const pausa = (): void => { document.body.classList.toggle('paused', document.hidden); };
    document.addEventListener('visibilitychange', pausa);
    return () => {
      ioEntrar.disconnect();
      ioSeccion.disconnect();
      ioViva.disconnect();
      timers.forEach((t) => clearTimeout(t));
      rm.removeEventListener('change', fijar);
      document.removeEventListener('visibilitychange', pausa);
    };
  }, []);
}

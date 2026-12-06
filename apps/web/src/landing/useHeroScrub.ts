import { useEffect, type RefObject } from 'react';
import { crearSaltos, descargarVideo } from './heroVideo.js';
import { clamp, recurso, smoothstep } from './util.js';

const VIDEO = recurso('media/hero-scrub.mp4');
const POSTER = recurso('media/hero-poster.jpg');
const FINAL = recurso('media/hero-ending.jpg');
const VIDEO_BYTES = 6503403; // tamaño real: respaldo si el servidor no manda Content-Length
const RAMPA = 0.036; // 20vh de los 560vh de recorrido

// Las cinco condiciones del hero fijo. Tienen que ser idénticas, carácter por carácter, a las del CSS (hero.css).
export const CONDICIONES_FIJO = [
  '(max-width: 720px)',
  '(orientation: portrait) and (max-width: 1024px)',
  '(orientation: portrait) and (pointer: coarse)',
  '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
  '(prefers-reduced-motion: reduce)',
];

interface Banda {
  el: HTMLElement;
  a: number;
  b: number;
  ramp: number;
  primera: boolean;
  ultima: boolean;
  op: number;
  k: number;
  viva: boolean | null;
}

/** Recorrido del hero: el scroll mueve el video y arma cada banda de texto. Escribe en el DOM solo si algo cambia. */
export function useHeroScrub(hero: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const raiz = hero.current;
    if (!raiz) return;
    const q = <T extends Element>(sel: string): T => raiz.querySelector(sel) as T;
    const escenario = q<HTMLElement>('.escenario');
    const video = q<HTMLVideoElement>('video');
    const poster = q<HTMLElement>('.poster');
    const posterFin = q<HTMLElement>('.poster-fin');
    const anillo = q<SVGSVGElement>('.anillo');
    const barra = q<HTMLElement>('.riel .poste');
    const rielTxt = q<HTMLElement>('.riel-txt');
    const ac = new AbortController();
    const senal = ac.signal;
    const lista = Array.from(raiz.querySelectorAll<HTMLElement>('.banda'));
    const bandas: Banda[] = lista.map((el, i) => ({
      el, a: Number(el.dataset.a), b: Number(el.dataset.b), ramp: Number(el.dataset.ramp ?? 0),
      primera: i === 0, ultima: i === lista.length - 1, op: -1, k: -1, viva: null,
    }));
    const pedirSalto = crearSaltos(video, senal);
    let top = 0, rango = 1, enPantalla = true, cargaK = 0, roto = false;
    let ultBarra = -1, ultFin = -1, ultTxt = '', ultTxtEn = 0;
    let meta = 0, mostrado = 0, raf: number | null = null, ultTick = 0, activo = false, iniciado = false, urlBlob = '';

    const medir = (): void => {
      top = raiz.getBoundingClientRect().top + window.scrollY;
      rango = Math.max(1, raiz.offsetHeight - window.innerHeight);
    };
    const progreso = (): number => clamp((window.scrollY - top) / rango, 0, 1);

    function textos(p: number): void {
      for (const b of bandas) {
        const f = Math.min(RAMPA, (b.b - b.a) / 3);
        let op = (b.primera ? 1 : smoothstep(p, b.a, b.a + f)) * (b.ultima ? 1 : 1 - smoothstep(p, b.b - f, b.b));
        if (b.primera && p > b.b) op = 0;
        let k = clamp((p - b.a) / (b.ramp || Math.min(0.05, (b.b - b.a) * 0.35)), 0, 1);
        if (b.primera) k = Math.max(k, cargaK);
        if (Math.abs(op - b.op) > 0.004 || ((op === 0 || op === 1) && op !== b.op)) { b.op = op; b.el.style.opacity = op.toFixed(3); }
        if (Math.abs(k - b.k) > 0.008 || ((k === 0 || k === 1) && k !== b.k)) { b.k = k; b.el.style.setProperty('--k', k.toFixed(3)); }
        const viva = op > 0.02;
        if (viva !== b.viva) { b.viva = viva; b.el.classList.toggle('viva', viva); }
      }
      if (Math.abs(p - ultBarra) > 0.002) { ultBarra = p; barra.style.setProperty('--p', p.toFixed(3)); }
      const ahora = performance.now();
      if (ahora - ultTxtEn > 100) {
        const txt = `0${p < 0.245 ? 1 : p < 0.5 ? 2 : p < 0.755 ? 3 : 4} / 04`;
        if (txt !== ultTxt) { ultTxt = txt; ultTxtEn = ahora; rielTxt.textContent = txt; }
      }
      if (roto) {
        const fin = smoothstep(p, 0.38, 0.72);
        if (Math.abs(fin - ultFin) > 0.01 || ((fin === 0 || fin === 1) && fin !== ultFin)) { ultFin = fin; posterFin.style.opacity = fin.toFixed(2); }
      }
    }

    // interpolación normalizada al tiempo real: misma sensación a 60 Hz y a 120 Hz, y descansa al llegar
    function tick(ahora: number): void {
      const dt = Math.min(100, ahora - (ultTick || ahora));
      ultTick = ahora;
      mostrado += (meta - mostrado) * (1 - Math.pow(1 - 0.16, dt / 16.667));
      if (Math.abs(meta - mostrado) < 0.0005) { mostrado = meta; raf = null; ultTick = 0; }
      else raf = requestAnimationFrame(tick);
      pedirSalto(mostrado * (video.duration || 0));
      textos(mostrado);
    }
    const alScroll = (): void => {
      meta = progreso();
      if (raf === null && enPantalla) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => {
      enPantalla = es[0]?.isIntersecting ?? true;
      if (enPantalla && activo) alScroll();
    });
    io.observe(raiz);

    function fallar(): void {
      if (roto) return;
      roto = true;
      posterFin.style.backgroundImage = `url('${FINAL}')`;
      escenario.classList.add('video-roto');
      ultFin = -1;
      textos(mostrado);
    }
    video.addEventListener('error', () => { if (activo) fallar(); }, { signal: senal });

    function iniciarUnaVez(): void {
      if (iniciado) return;
      iniciado = true;
      poster.style.backgroundImage = `url('${POSTER}')`;
      let empezo = false;
      const empezar = (): void => {
        if (empezo || senal.aborted) return;
        empezo = true;
        descargarVideo(VIDEO, VIDEO_BYTES, anillo, senal)
          .then((url) => {
            urlBlob = url;
            video.src = url;
            video.load();
            video.addEventListener('canplay', () => { pedirSalto(progreso() * video.duration); escenario.classList.add('video-listo'); }, { once: true, signal: senal });
          })
          .catch(() => { if (!senal.aborted) fallar(); });
      };
      // el póster gana la carrera por el ancho de banda: el video empieza cuando el póster ya está (o falló)
      const img = new Image();
      img.onload = empezar;
      img.onerror = empezar;
      img.src = POSTER;
      setTimeout(empezar, 4000);
    }

    function activar(): void {
      if (activo) return;
      activo = true;
      medir();
      iniciarUnaVez();
      window.addEventListener('scroll', alScroll, { passive: true, signal: senal });
      bandas.forEach((b) => { b.op = -1; b.k = -1; b.viva = null; });
      ultBarra = -1; ultFin = -1;
      mostrado = meta = progreso();
      textos(mostrado);
      alScroll();
    }
    function desactivar(): void {
      if (!activo) return;
      activo = false;
      window.removeEventListener('scroll', alScroll);
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; ultTick = 0; }
    }
    const listas = CONDICIONES_FIJO.map((c) => window.matchMedia(c));
    const aplicar = (): void => (listas.some((m) => m.matches) ? desactivar() : activar());
    listas.forEach((m) => m.addEventListener('change', aplicar, { signal: senal }));
    window.addEventListener('resize', () => { medir(); if (activo) alScroll(); }, { signal: senal });
    window.addEventListener('load', () => { medir(); if (activo) alScroll(); }, { signal: senal });
    aplicar();

    // la banda uno se arma sola al cargar; después manda el scroll
    let rafCarga = 0;
    if (activo) {
      const t0 = performance.now() + 350;
      const paso = (ahora: number): void => {
        const t = clamp((ahora - t0) / 1500, 0, 1);
        cargaK = 1 - Math.pow(1 - t, 3);
        textos(mostrado);
        if (t < 1) rafCarga = requestAnimationFrame(paso);
      };
      rafCarga = requestAnimationFrame(paso);
    } else cargaK = 1;

    return () => {
      ac.abort();
      io.disconnect();
      desactivar();
      cancelAnimationFrame(rafCarga);
      if (urlBlob) URL.revokeObjectURL(urlBlob);
    };
  }, [hero]);
}

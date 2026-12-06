// El video del hero llega como Blob (no todos los hosts aceptan pedir trozos del archivo, y sin eso el scrub no
// salta) y se descarga por partes detrás de un anillo de progreso honesto. Si pasan 20 s sin recibir nada, se corta
// y la página sigue con las imágenes fijas.

/** Saltos controlados: nunca dos a la vez. Se queda solo el último pedido y se lanza al terminar el anterior. */
export function crearSaltos(video: HTMLVideoElement, senal: AbortSignal): (t: number) => void {
  let ocupado = false;
  let pendiente: number | null = null;
  const pedir = (t: number): void => {
    if (!video.duration) return;
    const meta = Math.min(t, video.duration - 0.05);
    if (ocupado) {
      pendiente = meta;
      return;
    }
    ocupado = true;
    video.currentTime = meta;
  };
  video.addEventListener(
    'seeked',
    () => {
      ocupado = false;
      if (pendiente !== null) {
        const t = pendiente;
        pendiente = null;
        pedir(t);
      }
    },
    { signal: senal },
  );
  // salida de emergencia: un error no puede dejar el control bloqueado para siempre
  video.addEventListener(
    'error',
    () => {
      ocupado = false;
      pendiente = null;
    },
    { signal: senal },
  );
  return pedir;
}

/** Descarga el video por partes, pinta el progreso en el anillo (--ld) y devuelve la URL del Blob. */
export async function descargarVideo(url: string, bytesRespaldo: number, anillo: SVGSVGElement, senal: AbortSignal): Promise<string> {
  const ctrl = new AbortController();
  senal.addEventListener('abort', () => ctrl.abort(), { once: true });
  let vigia = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { priority: 'low', signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error('sin video');
    const total = Number(res.headers.get('Content-Length')) || bytesRespaldo;
    const lector = res.body.getReader();
    const trozos: Uint8Array[] = [];
    let llegado = 0;
    let ultimo = 0;
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      clearTimeout(vigia);
      vigia = setTimeout(() => ctrl.abort(), 20000);
      trozos.push(value);
      llegado += value.length;
      const frac = Math.min(1, llegado / total);
      const ahora = performance.now();
      if (ahora - ultimo > 100 || frac === 1) {
        ultimo = ahora;
        anillo.style.setProperty('--ld', String(Math.round(126 * (1 - frac))));
      }
    }
    anillo.style.setProperty('--ld', '0');
    return URL.createObjectURL(new Blob(trozos as BlobPart[], { type: 'video/mp4' }));
  } finally {
    clearTimeout(vigia);
  }
}

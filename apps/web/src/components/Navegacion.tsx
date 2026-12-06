// Barra superior (transparente sobre el hero, sólida después o en las vistas de la PWA) y menú en celular.
import { useEffect, useRef, useState } from 'react';
import type { AppView } from '../hooks/useHashRoute.js';
import { v } from '../landing/estilo.js';
import { Marca } from './Iconos.js';

interface NavLink {
  readonly href: string;
  readonly texto: string;
  readonly view?: AppView;
}

const ENLACES: readonly NavLink[] = [
  { href: '#como-funciona', texto: 'Cómo funciona' },
  { href: '#funciones', texto: 'Funciones' },
  { href: '#pagos', texto: 'Pagos' },
  { href: '#precios', texto: 'Precios' },
  { href: '#preguntas', texto: 'Preguntas' },
  { href: '#/reservar', texto: 'Reservar cita', view: 'client' },
  { href: '#/barbero', texto: 'Panel barbero', view: 'barber' },
];

function useBarraSolida(enabled: boolean): boolean {
  const [solida, setSolida] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setSolida(true);
      return;
    }
    let pendiente = false;
    const revisar = (): void => {
      pendiente = false;
      const hero = document.getElementById('inicio');
      // con el recorrido, la barra se vuelve sólida al terminar el hero; con el hero fijo, apenas se baja un poco
      const largo = hero && hero.offsetHeight > window.innerHeight * 1.5;
      const limite = hero && largo ? hero.offsetTop + hero.offsetHeight - window.innerHeight - 4 : 60;
      setSolida(window.scrollY > limite);
    };
    const alScroll = (): void => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(revisar);
    };
    revisar();
    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alScroll);
    return () => {
      window.removeEventListener('scroll', alScroll);
      window.removeEventListener('resize', alScroll);
    };
  }, [enabled]);
  return solida;
}

interface NavegacionProps {
  readonly currentView?: AppView;
}

export function Navegacion({ currentView = 'landing' }: NavegacionProps) {
  const isLanding = currentView === 'landing';
  const scrollSolida = useBarraSolida(isLanding);
  const solida = !isLanding || scrollSolida;
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.style.overflow = abierto ? 'hidden' : '';
    if (!abierto) return () => { document.documentElement.style.overflow = ''; };
    const alTeclado = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('keydown', alTeclado);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', alTeclado);
    };
  }, [abierto]);

  const cerrar = (): void => setAbierto(false);
  return (
    <>
      <nav className={`nav${solida ? ' solida' : ''}`} aria-label="Principal">
        <a className="marca" href={isLanding ? '#inicio' : '#/'} aria-label="Belleza-Ya, ir al inicio">
          <Marca />
          Belleza-Ya
        </a>
        <ul>
          {ENLACES.map((e) => {
            const activo = e.view !== undefined && e.view === currentView;
            return (
              <li key={e.href}>
                <a href={e.href} aria-current={activo ? 'page' : undefined}>
                  {e.texto}
                </a>
              </li>
            );
          })}
        </ul>
        <a className="btn chico" href="#probar">
          Quiero probarlo
        </a>
        <button
          ref={boton}
          className="menu-btn"
          type="button"
          aria-expanded={abierto}
          aria-controls="menu"
          aria-label={abierto ? 'Cerrar el menú' : 'Abrir el menú'}
          onClick={() => setAbierto((a) => !a)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </nav>
      <div className={`menu${abierto ? ' abierto' : ''}`} id="menu">
        {ENLACES.map((e, i) => (
          <a
            key={e.href}
            href={e.href}
            style={v({ '--i': String(i + 1) })}
            aria-current={e.view !== undefined && e.view === currentView ? 'page' : undefined}
            onClick={cerrar}
          >
            {e.texto}
          </a>
        ))}
        <a className="btn" href="#probar" onClick={cerrar}>
          Quiero probarlo
        </a>
      </div>
    </>
  );
}

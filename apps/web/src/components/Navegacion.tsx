// Barra superior (transparente sobre el hero, sólida después) y menú de pantalla completa en el celular.
import { useEffect, useRef, useState } from 'react';
import { v } from '../landing/estilo.js';
import { Marca } from './Iconos.js';

const ENLACES = [
  { href: '#como-funciona', texto: 'Cómo funciona' },
  { href: '#funciones', texto: 'Funciones' },
  { href: '#pagos', texto: 'Pagos' },
  { href: '#precios', texto: 'Precios' },
  { href: '#preguntas', texto: 'Preguntas' },
];

function useBarraSolida(): boolean {
  const [solida, setSolida] = useState(false);
  useEffect(() => {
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
  }, []);
  return solida;
}

export function Navegacion() {
  const solida = useBarraSolida();
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.style.overflow = abierto ? 'hidden' : '';
    if (!abierto) return;
    const alTeclado = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('keydown', alTeclado);
    return () => document.removeEventListener('keydown', alTeclado);
  }, [abierto]);

  const cerrar = (): void => setAbierto(false);
  return (
    <>
      <nav className={`nav${solida ? ' solida' : ''}`} aria-label="Principal">
        <a className="marca" href="#inicio" aria-label="Belleza-Ya, ir al inicio">
          <Marca />
          Belleza-Ya
        </a>
        <ul>
          {ENLACES.map((e) => (
            <li key={e.href}>
              <a href={e.href}>{e.texto}</a>
            </li>
          ))}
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
          <a key={e.href} href={e.href} style={v({ '--i': String(i + 1) })} onClick={cerrar}>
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

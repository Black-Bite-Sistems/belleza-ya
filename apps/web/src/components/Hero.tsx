// Hero con el video de la navaja atado al scroll: cuatro bandas de texto que se arman con el recorrido. En
// celulares y con movimiento reducido se ve la versión fija (la decide el CSS con las mismas cinco condiciones).
import { useRef } from 'react';
import { v } from '../landing/estilo.js';
import { useHeroScrub } from '../landing/useHeroScrub.js';
import { Flecha, IconoBajar } from './Iconos.js';
import { Neon } from './Neon.js';
import { Titular, type Entrada } from './Titular.js';

interface DatosBanda {
  a: number;
  b: number;
  entrada: Entrada;
  velo?: string;
  spread?: number;
  chip?: { texto: string; azul?: boolean };
  titulo: { texto: string; neon: string; azul?: boolean };
  bajada: string;
  pista?: boolean;
  llamada?: boolean;
}

// Rangos en progreso de scroll (0 a 1). Validados con la prueba de flick: 120, 240 y 360 px por paso de rueda.
const BANDAS: DatosBanda[] = [
  { a: 0, b: 0.235, entrada: 'aviso', velo: '.66', chip: { texto: 'Para barberías de Colombia' }, titulo: { texto: 'Tu barbería, con', neon: 'filo.' }, bajada: 'Agenda, caja y comisiones en un solo lugar.', pista: true },
  { a: 0.255, b: 0.49, entrada: 'hoja', chip: { texto: '01 · Agenda', azul: true }, titulo: { texto: 'Suelta el', neon: 'celular.', azul: true }, bajada: 'Tus clientes reservan solos desde tu enlace. Tú sigues cortando.' },
  { a: 0.51, b: 0.745, entrada: 'cuadrar', spread: 0.5, chip: { texto: '02 · Caja y comisiones' }, titulo: { texto: 'Que la caja', neon: 'cuadre.' }, bajada: 'Efectivo, Wompi y Nequi, cada uno en su lugar. Y a cada barbero, lo suyo.' },
  { a: 0.765, b: 1, entrada: 'asentar', velo: '.6', titulo: { texto: 'Corta el', neon: 'desorden.', azul: true }, bajada: 'Belleza-Ya pone el orden. Tú pones el talento.', llamada: true },
];

function Chip({ texto, azul = false }: { texto: string; azul?: boolean | undefined }) {
  return (
    <p className={`chip${azul ? ' azul' : ''}`}>
      <i></i>
      {texto}
    </p>
  );
}

function Banda({ datos, indice }: { datos: DatosBanda; indice: number }) {
  return (
    <div
      className="banda"
      data-a={datos.a}
      data-b={datos.b}
      data-entrada={datos.entrada}
      style={datos.velo ? v({ '--velo': datos.velo }) : undefined}
    >
      {datos.chip && <Chip texto={datos.chip.texto} azul={datos.chip.azul} />}
      <Titular
        nivel={indice === 0 ? 1 : 2}
        texto={datos.titulo.texto}
        neon={datos.titulo.neon}
        azul={datos.titulo.azul ?? false}
        entrada={datos.entrada}
        semilla={4217 + indice * 97}
        spread={datos.spread ?? 0.45}
      />
      <p className="bajada">{datos.bajada}</p>
      {datos.pista && (
        <p className="pista">
          <IconoBajar />
          Baja y abre la navaja
        </p>
      )}
      {datos.llamada && (
        <div className="fila">
          <a className="btn" href="#probar">
            Quiero probar Belleza-Ya
            <Flecha />
          </a>
          <a className="lnk" href="#como-funciona">
            Ver cómo funciona
          </a>
        </div>
      )}
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  useHeroScrub(ref);
  return (
    <section className="hero" id="inicio" aria-label="Presentación" ref={ref}>
      <div className="escenario">
        <div className="fondo" aria-hidden="true">
          <div className="fijo-img"></div>
          <div className="cuadro">
            <div className="poster"></div>
            <div className="poster-fin"></div>
            <video preload="none" muted playsInline aria-hidden="true" tabIndex={-1}></video>
          </div>
        </div>
        <div className="velo" aria-hidden="true"></div>

        <div className="bandas">
          {BANDAS.map((b, i) => (
            <Banda key={b.a} datos={b} indice={i} />
          ))}
        </div>

        <div className="riel" aria-hidden="true">
          <span className="via">
            <b className="poste"></b>
          </span>
          <span className="riel-txt">01 / 04</span>
        </div>
        <svg className="anillo" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(246,238,230,.2)" strokeWidth="3" />
          <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="126" style={v({ strokeDashoffset: 'var(--ld,126)' })} />
        </svg>

        <div className="fijo">
          <Chip texto="Para barberías de Colombia" />
          <h1 className="titular">
            Tu barbería, con <Neon>filo.</Neon>
          </h1>
          <p className="bajada">Agenda, caja y comisiones en un solo lugar.</p>
          <a className="btn" href="#probar">
            Quiero probar Belleza-Ya
            <Flecha />
          </a>
        </div>
      </div>
    </section>
  );
}

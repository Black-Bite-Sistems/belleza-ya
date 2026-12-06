// El momento interactivo: el sábado de una barbería sin orden (mensajes y papelitos) y, al mantener presionado,
// la navaja cruza el tablero y deja la agenda y la caja en orden. Pantallas de ejemplo.
import { useRef } from 'react';
import { v } from '../landing/estilo.js';
import { useAfeitar } from '../landing/useAfeitar.js';
import { Neon } from './Neon.js';

const COLUMNAS = [
  { inicial: 'A', nombre: 'Andrés', citas: [['9:00', 'Corte clásico', 'Kevin'], ['10:00', 'Corte y barba', 'Julián'], ['11:30', 'Barba', 'Mateo']] },
  { inicial: 'C', nombre: 'Camilo', citas: [['9:30', 'Corte', 'Santiago'], ['10:30', 'Corte niño', 'Samuel'], ['2:00', 'Corte y barba', 'David']] },
  { inicial: 'Y', nombre: 'Yeison', citas: [['9:00', 'Barba', 'Óscar'], ['11:00', 'Corte clásico', 'Brayan'], ['3:00', 'Corte', 'Felipe']] },
];

const DESORDEN = [
  ['glo g1', 'Parce, ¿tienes turno hoy?'],
  ['glo g2', '¿A qué hora me atiendes?'],
  ['glo g3 mio', 'Ya no voy, perdón'],
  ['glo g4', '¿Cuánto vale corte y barba?'],
  ['glo g5 mio', 'Llego en 10'],
  ['nota n1', 'Andrés: ¿3 cortes o 4?'],
  ['nota n2', 'Fiado Kevin $15.000'],
  ['nota n3', 'Caja: faltan $40.000'],
  ['nota n4', 'Dos a las 3:00 pm'],
  ['perd', '12 llamadas perdidas'],
];

const CAJA = [['Efectivo', '$180.000'], ['Wompi', '$95.000'], ['Nequi', '$120.000']];

export function Desorden() {
  const seccion = useRef<HTMLElement>(null);
  const tablero = useRef<HTMLDivElement>(null);
  const { hecho, anuncio, boton } = useAfeitar(seccion, tablero);
  return (
    <section className="sec s-caos" id="desorden" aria-labelledby="t-desorden" ref={seccion}>
      <div className="dentro">
        <p className="eti rev">Un sábado cualquiera</p>
        <h2 className="tit cambia rev" id="t-desorden" style={v({ '--i': '1' })}>
          <span className="antes" aria-hidden={hecho || undefined}>
            Así se ve el <Neon>desorden.</Neon>
          </span>
          <span className="despues" aria-hidden={!hecho || undefined}>
            Y así se ve con <Neon azul>filo.</Neon>
          </span>
        </h2>
        <p className="sr" aria-live="polite">
          {anuncio}
        </p>

        <div className="tablero rev" ref={tablero} style={v({ '--i': '2' })}>
          <div className="limpio" aria-hidden="true">
            {COLUMNAS.map((c) => (
              <div className="col" key={c.nombre}>
                <h3>
                  <b>{c.inicial}</b>
                  {c.nombre}
                </h3>
                {c.citas.map(([hora, servicio, cliente]) => (
                  <p className="cita" key={hora}>
                    <span>{hora}</span>
                    {servicio}
                    <small>{cliente}</small>
                  </p>
                ))}
              </div>
            ))}
            <div className="tirilla">
              <h3>Caja del día</h3>
              <dl>
                {CAJA.map(([medio, valor]) => (
                  <div key={medio}>
                    <dt>{medio}</dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
                <div className="tot">
                  <dt>Total</dt>
                  <dd>$395.000</dd>
                </div>
              </dl>
              <strong className="sello">Cuadra</strong>
            </div>
          </div>
          <div className="sucio-m" aria-hidden="true">
            <div className="sucio">
              {DESORDEN.map(([clase, texto]) => (
                <span className={clase} key={texto}>
                  {texto}
                </span>
              ))}
            </div>
          </div>
          <div className="carril" aria-hidden="true">
            <i className="cuchilla"></i>
          </div>
          <button className="afeitar" type="button" ref={boton} tabIndex={hecho ? -1 : 0}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(27,16,5,.25)" strokeWidth="4" />
              <circle className="av" cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="126" strokeDashoffset="126" />
            </svg>
            <span>Mantén presionado para afeitarlo</span>
          </button>
        </div>
        <div className="caos-pie">
          <p className="cierre">Lo mismo de siempre, pero en orden.</p>
          <p className="ejemplo">Pantalla de ejemplo.</p>
        </div>
      </div>
    </section>
  );
}

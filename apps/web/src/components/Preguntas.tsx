// Preguntas frecuentes: las objeciones reales de los dueños de barbería, en acordeón. La primera abre sola.
import { useState } from 'react';
import { v } from '../landing/estilo.js';
import { Neon } from './Neon.js';

const PREGUNTAS = [
  ['¿Necesito una cuenta de Wompi?', 'No. Sin Wompi tus clientes reservan igual y pagan en el local, en efectivo o por Nequi. Si quieres cobrar abonos en línea, conectas tu propia cuenta de Wompi.'],
  ['¿Belleza-Ya se queda con parte de lo que cobro?', 'No. La plata de tus clientes va directo a tu Wompi o a tu Nequi. Belleza-Ya solo cobra la suscripción mensual.'],
  ['¿Mis barberos pueden cobrar a su Nequi personal?', 'Sí. Cada pago queda anotado con quién lo recibió, y en el cuadre se descuenta de lo que les debes por comisiones.'],
  ['¿Mis clientes tienen que instalar algo o crear cuenta?', 'No. Reservan desde tu enlace con su nombre y su celular.'],
  ['¿Qué pasa si un mes no pago?', 'Hay unos días de gracia y después se pausan las reservas nuevas. Tus datos no se borran. Entras, pagas y sigues donde ibas.'],
  ['¿Hace facturación electrónica?', 'No. Belleza-Ya lleva el registro interno de tus ventas, pero no emite facturación electrónica ante la DIAN.'],
] as const;

export function Preguntas() {
  const [abiertas, setAbiertas] = useState<ReadonlySet<number>>(() => new Set([0]));
  const alternar = (i: number): void =>
    setAbiertas((prev) => {
      const sig = new Set(prev);
      if (sig.has(i)) sig.delete(i);
      else sig.add(i);
      return sig;
    });
  return (
    <section className="sec s-faq" id="preguntas" aria-labelledby="t-faq">
      <div className="dentro faq">
        <div className="faq-lado">
          <p className="eti azul rev">Preguntas</p>
          <h2 className="tit rev" id="t-faq" style={v({ '--i': '1' })}>
            Lo que todos <Neon azul>preguntan.</Neon>
          </h2>
          <div className="faq-navaja rev" style={v({ '--i': '2' })} aria-hidden="true">
            <i></i>
          </div>
        </div>
        <div className="acordeon rev" style={v({ '--i': '2' })}>
          {PREGUNTAS.map(([p, r], i) => {
            const abierta = abiertas.has(i);
            return (
              <div className={`q${abierta ? ' abierta' : ''}`} key={p}>
                <h3>
                  <button type="button" id={`q${i}`} aria-expanded={abierta} aria-controls={`r${i}`} onClick={() => alternar(i)}>
                    {p}
                    <i aria-hidden="true"></i>
                  </button>
                </h3>
                <div className="r" id={`r${i}`} role="region" aria-labelledby={`q${i}`}>
                  <div>
                    <p>{r}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

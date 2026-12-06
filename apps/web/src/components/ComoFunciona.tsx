// Tres pasos con la línea de poste de barbero que se dibuja con el scroll.
import { Neon } from './Neon.js';
import { useRef } from 'react';
import { v } from '../landing/estilo.js';
import { useHilo } from '../landing/useHilo.js';

export function ComoFunciona() {
  const pasos = useRef<HTMLDivElement>(null);
  const hilo = useRef<HTMLElement>(null);
  useHilo(pasos, hilo);
  return (
    <section className="sec s-pasos" id="como-funciona" aria-labelledby="t-pasos">
      <div className="dentro">
        <div className="cab-centro">
          <p className="eti azul rev">Cómo funciona</p>
          <h2 className="tit rev" id="t-pasos" style={v({'--i': '1'})}>Tres pasos y <Neon azul>abres.</Neon></h2>
        </div>
        <div className="pasos" ref={pasos}>
          <div className="hilo" aria-hidden="true"><b className="poste" ref={hilo}></b></div>
    
          <article className="paso">
            <div className="num" aria-hidden="true">01</div>
            <div className="txt"><h3>Arma tu barbería</h3><p>Horarios, barberos, servicios y precios. Cada barbero con su comisión.</p></div>
            <div className="vin v1" aria-hidden="true">
              <div className="vin-cab"><span>Barberos</span><span className="ejemplo">Ejemplo</span></div>
              <ul>
                <li><b>A</b><span>Andrés</span><em>Servicios 50 %</em><em>Productos 10 %</em></li>
                <li><b>C</b><span>Camilo</span><em>Servicios 45 %</em><em>Productos 10 %</em></li>
                <li><b>Y</b><span>Yeison</span><em>Servicios 50 %</em><em>Productos 15 %</em></li>
              </ul>
              <div className="vin-pie"><span>Lunes a sábado</span><span>9:00 a 7:00</span></div>
            </div>
          </article>
    
          <article className="paso al-reves">
            <div className="num" aria-hidden="true">02</div>
            <div className="txt"><h3>Comparte tu enlace</h3><p>Tus clientes ven solo las horas libres de verdad, eligen barbero y dejan su celular. Sin crear cuenta.</p></div>
            <div className="vin v2" aria-hidden="true">
              <div className="cel">
                <div className="cel-cab"><i></i>Tu enlace de reservas<span className="ejemplo">Ejemplo</span></div>
                <strong>Barbería La Esquina</strong>
                <div className="chips"><span className="on">Andrés</span><span>Camilo</span><span>Yeison</span></div>
                <div className="horas"><span className="no">9:00</span><span>9:30</span><span className="no">10:00</span><span className="pick">10:30</span><span>11:00</span><span className="no">11:30</span></div>
                <div className="cel-btn">Reservar 10:30</div>
              </div>
            </div>
          </article>
    
          <article className="paso">
            <div className="num" aria-hidden="true">03</div>
            <div className="txt"><h3>Cobra y cierra</h3><p>Al terminar el corte cobras, sumas la cera o la propina, y la caja queda hecha.</p></div>
            <div className="vin v3" aria-hidden="true">
              <div className="vin-cab"><span>Cobrar</span><span className="ejemplo">Ejemplo</span></div>
              <dl>
                <div><dt>Corte clásico</dt><dd>$25.000</dd></div>
                <div className="mas"><dt>+ Cera mate</dt><dd>$18.000</dd></div>
                <div className="mas"><dt>+ Propina</dt><dd>$5.000</dd></div>
                <div className="tot"><dt>Total</dt><dd>$48.000</dd></div>
              </dl>
              <div className="medios"><span>Efectivo</span><span className="on">Nequi</span><span>Wompi</span></div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

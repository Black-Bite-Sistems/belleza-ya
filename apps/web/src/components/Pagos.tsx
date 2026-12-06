// Por dónde va la plata: Wompi, Nequi y efectivo directo a la barbería.
import { Neon } from './Neon.js';
import { v } from '../landing/estilo.js';

export function Pagos() {
  return (
    <section className="sec s-pagos" id="pagos" aria-labelledby="t-pagos">
      <div className="dentro">
        <div className="cab-dos">
          <div>
            <p className="eti azul rev">Pagos</p>
            <h2 className="tit rev" id="t-pagos" style={v({'--i': '1'})}>La plata va directo a <Neon azul>ti.</Neon></h2>
          </div>
          <p className="plomo rev" style={v({'--i': '2'})}>Belleza-Ya no toca la plata de tus clientes. Va a tu Wompi, a tu Nequi o a tu caja. Nosotros solo cobramos la suscripción.</p>
        </div>
        <div className="flujo" id="flujo">
          <div className="nodo rev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></svg>Tu cliente</div>
          <div className="vias">
            <article className="via"><span className="tubo" aria-hidden="true"><i></i></span><div className="medio"><h3>Wompi</h3><p>Conectas tu propia cuenta y cobras abonos en línea. Es opcional.</p></div></article>
            <article className="via azul"><span className="tubo" aria-hidden="true"><i></i></span><div className="medio"><h3>Nequi con QR</h3><p>El cliente escanea y paga. Sirve el Nequi del negocio o el personal del barbero. Tú confirmas que llegó.</p></div></article>
            <article className="via crema"><span className="tubo" aria-hidden="true"><i></i></span><div className="medio"><h3>Efectivo</h3><p>Se anota en la caja, igual que todo lo demás.</p></div></article>
          </div>
          <div className="nodo fin rev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6v10H3z" /><path d="M9 20v-6h6v6" /></svg>Tu barbería</div>
        </div>
        <p className="nota-pago rev">Si un barbero cobra en su Nequi, Belleza-Ya lo anota y lo descuenta de su comisión.</p>
      </div>
    </section>
  );
}

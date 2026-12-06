// Tablero de precios. Los planes son Básico y Pro, mensual o anual (docs/SPEC.md); los precios no están decididos,
// por eso se muestran «por anunciar».
import { Flecha } from './Iconos.js';
import { Neon } from './Neon.js';
import { v } from '../landing/estilo.js';

export function Precios() {
  return (
    <section className="sec s-precios" id="precios" aria-labelledby="t-precios">
      <div className="dentro precios">
        <div className="pizarra rev" id="pizarra">
          <span className="clavo" aria-hidden="true"></span>
          <dl>
            <div><dt>Tu enlace de reservas</dt><dd>incluido</dd></div>
            <div><dt>Agenda para todos tus barberos</dt><dd>incluido</dd></div>
            <div><dt>Caja con efectivo, Wompi y Nequi</dt><dd>incluido</dd></div>
            <div><dt>Comisiones y liquidaciones</dt><dd>incluido</dd></div>
            <div><dt>Inventario</dt><dd>incluido</dd></div>
            <div><dt>Tarjeta de fidelidad</dt><dd>incluido</dd></div>
            <div className="cero"><dt>Comisión sobre tus ventas</dt><dd>$0</dd></div>
            <div className="total"><dt>Plan Básico, mensual o anual</dt><dd>por anunciar</dd></div>
            <div className="total"><dt>Plan Pro, mensual o anual</dt><dd>por anunciar</dd></div>
          </dl>
        </div>
        <div className="precios-txt">
          <p className="eti rev">Precios</p>
          <h2 className="tit rev" id="t-precios" style={v({'--i': '1'})}>Dos planes. Sin letra <Neon>pequeña.</Neon></h2>
          <p className="plomo rev" style={v({'--i': '2'})}>Básico y Pro, con pago mensual o anual. Todavía estamos definiendo los precios. Los de la lista lo saben primero.</p>
          <p className="chica rev" style={v({'--i': '3'})}>Si un mes no pagas, no se borra nada.</p>
          <a className="btn rev" style={v({'--i': '4'})} href="#probar">Quiero probar Belleza-Ya<Flecha /></a>
        </div>
      </div>
    </section>
  );
}

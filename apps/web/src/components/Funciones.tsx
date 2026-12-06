// Pared de azulejo con un aviso por función.
import { Neon } from './Neon.js';
import { TarjetaFidelidad } from './TarjetaFidelidad.js';
import { v } from '../landing/estilo.js';

export function Funciones() {
  return (
    <section className="sec s-func" id="funciones" aria-labelledby="t-func">
      <div className="dentro">
        <div className="cab-lado">
          <p className="eti rev">Funciones</p>
          <h2 className="tit rev" id="t-func" style={v({'--i': '1'})}>Lo que hace por ti, corte a <Neon>corte.</Neon></h2>
        </div>
        <div className="pared">
          <article className="aviso av-agenda rev" style={v({'--i': '0'})}>
            <h3>Agenda sin cruces</h3>
            <p>Dos clientes nunca quedan a la misma hora con el mismo barbero. El que llega sin cita también ocupa su espacio.</p>
            <div className="mini-agenda" aria-hidden="true">
              <span className="h">9:00</span><span className="h">9:30</span><span className="h">10:00</span><span className="h">10:30</span><span className="h">11:00</span>
              <i className="blo b1">Kevin</i><i className="blo b2">Julián</i><i className="blo nuevo">Mateo</i>
            </div>
          </article>
    
          <article className="aviso av-caja rev" style={v({'--i': '1'})}>
            <h3>Caja que cuadra</h3>
            <p>Efectivo, Wompi y Nequi por separado. Al cerrar sabes cuánto entró y por dónde.</p>
            <div className="ticket" aria-hidden="true"><div className="papel">
              <b>Cierre de caja</b>
              <span><em>Cortes</em><em>11</em></span>
              <span><em>Barbas</em><em>4</em></span>
              <span><em>Productos</em><em>3</em></span>
              <span className="sep"><em>Efectivo</em><em>$180.000</em></span>
              <span><em>Wompi</em><em>$95.000</em></span>
              <span><em>Nequi</em><em>$120.000</em></span>
              <span className="tot"><em>Total</em><em>$395.000</em></span>
              <strong className="cuadra">Cuadra</strong>
              <small>Ejemplo</small>
            </div></div>
          </article>
    
          <article className="aviso av-comi rev" style={v({'--i': '2'})}>
            <h3>Comisiones exactas</h3>
            <p>Un porcentaje por servicios y otro por productos. Lo que un barbero cobró en su Nequi se descuenta solo.</p>
            <div className="barras" aria-hidden="true">
              <span style={v({'--v': '.86'})}><em>Andrés</em><b className="poste"></b></span>
              <span style={v({'--v': '.62'})}><em>Camilo</em><b className="poste"></b></span>
              <span style={v({'--v': '.74'})}><em>Yeison</em><b className="poste"></b></span>
            </div>
          </article>
    
          <article className="aviso av-inv rev" style={v({'--i': '3'})}>
            <h3>Inventario con historial</h3>
            <p>Cada cera vendida descuenta una unidad y deja rastro. Te avisa cuando algo se está acabando.</p>
            <div className="repisa" aria-hidden="true">
              <span><i className="tarro"></i>Cera<b>12</b></span>
              <span><i className="tarro alto"></i>Aceite<b>7</b></span>
              <span className="poco"><i className="tarro"></i>Pomada<b>2</b></span>
            </div>
          </article>
    
          <article className="aviso av-fid rev" style={v({'--i': '4'})}>
            <h3>Tarjeta de fidelidad</h3>
            <p>Un sello por cada corte. El corte gratis lo aplica el barbero en el local.</p>
            <TarjetaFidelidad />
          </article>
    
          <article className="aviso av-rep rev" style={v({'--i': '5'})}>
            <h3>Reportes que no cambian</h3>
            <p>Si mañana subes el precio del corte, los reportes de ayer siguen igual.</p>
            <div className="ayer-hoy" aria-hidden="true">
              <span className="ayer"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="4" y="9" width="12" height="8" rx="2" /><path d="M7 9V6a3 3 0 016 0v3" /></svg>Ayer<b>$25.000</b></span>
              <span className="hoy">Hoy<b><s>$25.000</s> <u>$28.000</u></b></span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

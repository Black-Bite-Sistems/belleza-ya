// Tablero de precios. Los planes y la forma de pago salen de los contratos compartidos (@belleza-ya/shared), la
// misma fuente que usa la API. Los precios no están decididos: se muestran «por anunciar».
import { BillingInterval, MembershipPlanCode } from '@belleza-ya/shared';
import { v } from '../landing/estilo.js';
import { Flecha } from './Iconos.js';
import { Neon } from './Neon.js';

const INCLUIDO = [
  'Tu enlace de reservas',
  'Agenda para todos tus barberos',
  'Caja con efectivo, Wompi y Nequi',
  'Comisiones y liquidaciones',
  'Inventario',
  'Tarjeta de fidelidad',
];

const NOMBRE_PLAN: Record<MembershipPlanCode, string> = {
  [MembershipPlanCode.BASIC]: 'Plan Básico',
  [MembershipPlanCode.PRO]: 'Plan Pro',
};
const NOMBRE_PAGO: Record<BillingInterval, string> = {
  [BillingInterval.MONTHLY]: 'mensual',
  [BillingInterval.ANNUAL]: 'anual',
};
const PAGOS = Object.values(BillingInterval).map((i) => NOMBRE_PAGO[i]).join(' o ');
const PLANES = Object.values(MembershipPlanCode).map((c) => `${NOMBRE_PLAN[c]}, ${PAGOS}`);

export function Precios() {
  return (
    <section className="sec s-precios" id="precios" aria-labelledby="t-precios">
      <div className="dentro precios">
        <div className="pizarra rev">
          <span className="clavo" aria-hidden="true"></span>
          <dl>
            {INCLUIDO.map((item) => (
              <div key={item}>
                <dt>{item}</dt>
                <dd>incluido</dd>
              </div>
            ))}
            <div className="cero">
              <dt>Comisión sobre tus ventas</dt>
              <dd>$0</dd>
            </div>
            {PLANES.map((plan) => (
              <div className="total" key={plan}>
                <dt>{plan}</dt>
                <dd>por anunciar</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="precios-txt">
          <p className="eti rev">Precios</p>
          <h2 className="tit rev" id="t-precios" style={v({ '--i': '1' })}>
            Dos planes. Sin letra <Neon>pequeña.</Neon>
          </h2>
          <p className="plomo rev" style={v({ '--i': '2' })}>
            Básico y Pro, con pago mensual o anual. Todavía estamos definiendo los precios. Los de la lista lo saben primero.
          </p>
          <p className="chica rev" style={v({ '--i': '3' })}>
            Si un mes no pagas, no se borra nada.
          </p>
          <a className="btn rev" style={v({ '--i': '4' })} href="#probar">
            Quiero probar Belleza-Ya
            <Flecha />
          </a>
        </div>
      </div>
    </section>
  );
}

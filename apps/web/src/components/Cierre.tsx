// Cierre: el aviso de neón grande y la única llamada a la acción de toda la página (el formulario).
import { v } from '../landing/estilo.js';
import { Formulario } from './Formulario.js';
import { Neon } from './Neon.js';

export function Cierre() {
  return (
    <section className="sec s-cierre" id="probar" aria-labelledby="t-cierre">
      <div className="dentro cierre-in">
        <p className="letrero rev" aria-hidden="true">
          <Neon>Abrimos</Neon> <Neon azul>pronto</Neon>
        </p>
        <h2 className="tit rev" id="t-cierre" style={v({ '--i': '1' })}>
          Sé de los primeros en la silla.
        </h2>
        <p className="plomo rev" style={v({ '--i': '2' })}>
          Déjanos tus datos y te escribimos cuando abramos. Sin compromiso.
        </p>
        <Formulario />
      </div>
      <div className="piso" aria-hidden="true">
        <i></i>
      </div>
    </section>
  );
}

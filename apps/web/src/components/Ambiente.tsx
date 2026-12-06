// Fondo fijo de toda la página: resplandores de neón que derivan despacio, azulejo, grano y doce motas de polvo.
// Con movimiento reducido el CSS esconde las motas y detiene todo.
import { v } from '../landing/estilo.js';
import { rng } from '../landing/util.js';

const r = rng(77);
const MOTAS = Array.from({ length: 12 }, () => ({
  '--x': `${(r() * 100).toFixed(1)}%`,
  '--y': `${(20 + r() * 80).toFixed(1)}%`,
  '--mx': `${((r() - 0.5) * 16).toFixed(1)}vw`,
  '--t': `${(18 + r() * 22).toFixed(1)}s`,
  '--d': `${(-r() * 30).toFixed(1)}s`,
}));

export function Ambiente() {
  return (
    <div className="amb" aria-hidden="true">
      <i className="r"></i>
      <i className="a"></i>
      <div className="azulejo"></div>
      <div className="grano"></div>
      {MOTAS.map((m, i) => (
        <span key={i} className="mota" style={v(m)}></span>
      ))}
    </div>
  );
}

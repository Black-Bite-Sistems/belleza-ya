// Pie de página.
import { Marca } from './Iconos.js';

export function Pie() {
  return (
    <footer className="pie">
      <div className="dentro pie-in">
        <div>
          <a className="marca" href="#inicio" aria-label="Belleza-Ya, ir al inicio">
            <Marca />
            Belleza-Ya
          </a>
          <p>Hecho en Colombia para barberías de barrio.</p>
        </div>
        <ul>
          <li><a href="#como-funciona">Cómo funciona</a></li>
          <li><a href="#funciones">Funciones</a></li>
          <li><a href="#pagos">Pagos</a></li>
          <li><a href="#precios">Precios</a></li>
          <li><a href="#preguntas">Preguntas</a></li>
        </ul>
        <p className="legal">Belleza-Ya está en construcción. Las pantallas de esta página son ejemplos.<br />© 2026 Belleza-Ya</p>
      </div>
    </footer>
  );
}

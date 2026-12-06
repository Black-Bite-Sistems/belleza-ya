// Pie de página.
import { Marca } from './Iconos.js';

export function Pie() {
  return (
    <footer className="pie">
      <div className="dentro pie-in">
        <div>
          <a className="marca" href="#/" aria-label="Belleza-Ya, ir al inicio">
            <Marca />
            Belleza-Ya
          </a>
          <p>Hecho en Colombia para barberías de barrio.</p>
        </div>
        <ul>
          <li><a className="min-h-[44px]" href="#como-funciona">Cómo funciona</a></li>
          <li><a className="min-h-[44px]" href="#funciones">Funciones</a></li>
          <li><a className="min-h-[44px]" href="#pagos">Pagos</a></li>
          <li><a className="min-h-[44px]" href="#precios">Precios</a></li>
          <li><a className="min-h-[44px]" href="#preguntas">Preguntas</a></li>
          <li><a className="min-h-[44px]" href="#/reservar">Reservar cita</a></li>
          <li><a className="min-h-[44px]" href="#/barbero">Panel barbero</a></li>
        </ul>
        <p className="legal">Belleza-Ya está en construcción. Las pantallas de esta página son ejemplos.<br />© 2026 Belleza-Ya</p>
      </div>
    </footer>
  );
}

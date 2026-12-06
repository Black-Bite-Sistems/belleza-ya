import { useState } from 'react';

const TOTAL_STAMPS = 5;

export function HeroSection() {
  const [stamps, setStamps] = useState<number>(3);
  const rewardReady = stamps >= TOTAL_STAMPS;

  const handleSimulateVisit = () => {
    setStamps((prev) => (prev >= TOTAL_STAMPS ? 0 : prev + 1));
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">Agenda, caja y fidelidad para tu salón</h1>
        <p className="hero-lead">
          Turnos sin cruces, inventario Kardex, comisiones exactas y sellos por celular.
        </p>
        <div className="actions">
          <a className="btn" href="#modulos">
            Explorar arquitectura
          </a>
          <a href="#planes">Ver membresías</a>
        </div>
      </div>

      <aside className="card-stock" aria-label="Simulador de tarjeta de fidelidad">
        <h3>Tarjeta de fidelidad</h3>
        <p className="muted">
          Cinco sellos completados desbloquean el sexto servicio sin costo.
        </p>
        <div className="stamp-row" role="group" aria-label="Progreso de sellos">
          {Array.from({ length: TOTAL_STAMPS }, (_, index) => {
            const filled = index < stamps;
            return (
              <span
                key={index}
                className={`stamp ${filled ? 'stamp-filled' : ''}`}
                aria-label={`Sello ${index + 1} ${filled ? 'completado' : 'pendiente'}`}
              >
                {index + 1}
              </span>
            );
          })}
          <span
            className={`stamp stamp-reward ${rewardReady ? 'stamp-filled' : ''}`}
            aria-label={rewardReady ? 'Sexto corte gratis listo' : 'Premio sexto corte'}
          >
            6°
          </span>
        </div>
        <button type="button" className="btn" onClick={handleSimulateVisit}>
          {rewardReady ? 'Redimir corte gratis y reiniciar' : 'Registrar visita completada'}
        </button>
      </aside>
    </section>
  );
}

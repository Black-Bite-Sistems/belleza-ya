import { HeroSection } from './components/HeroSection.js';
import { ModulesOverview } from './components/ModulesOverview.js';
import { PlansSection } from './components/PlansSection.js';

export function App() {
  return (
    <div className="shell">
      <header className="topbar">
        <a className="wordmark" href="#inicio">
          Belleza-Ya
        </a>
        <nav className="nav-links" aria-label="Navegación principal">
          <a href="#modulos">Módulos</a>
          <a href="#planes">Membresías</a>
          <a href="https://github.com/Black-Bite-Sistems/belleza-ya">Repositorio</a>
        </nav>
      </header>

      <main id="inicio">
        <HeroSection />
        <ModulesOverview />
        <PlansSection />
      </main>

      <footer className="footer">
        <span>Black Byte Sistems, Belleza-Ya</span>
        <span>Arquitectura modular con cumplimiento Ley 1581 Habeas Data</span>
      </footer>
    </div>
  );
}

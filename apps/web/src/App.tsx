import { Ambiente } from './components/Ambiente.js';
import { Navegacion } from './components/Navegacion.js';
import { Pie } from './components/Pie.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { BarberPanelPage } from './pages/BarberPanelPage.js';
import { ClientBookingPage } from './pages/ClientBookingPage.js';
import { LandingPage } from './pages/LandingPage.js';

export function App() {
  const { route, navigate } = useHashRoute();

  return (
    <>
      <a className="salto" href="#main">
        Saltar al contenido
      </a>
      <Ambiente />
      <Navegacion currentView={route.view} />
      {route.view === 'landing' && <LandingPage />}
      {route.view === 'client' && (
        <ClientBookingPage routeSlug={route.tenantSlug} onNavigate={navigate} />
      )}
      {route.view === 'barber' && <BarberPanelPage />}
      <Pie />
    </>
  );
}

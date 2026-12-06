import { Cierre } from '../components/Cierre.js';
import { ComoFunciona } from '../components/ComoFunciona.js';
import { Desorden } from '../components/Desorden.js';
import { Funciones } from '../components/Funciones.js';
import { Hero } from '../components/Hero.js';
import { Pagos } from '../components/Pagos.js';
import { Precios } from '../components/Precios.js';
import { Preguntas } from '../components/Preguntas.js';
import { useRevelar } from '../landing/useRevelar.js';

export function LandingPage() {
  useRevelar();
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <Desorden />
      <ComoFunciona />
      <Funciones />
      <Pagos />
      <Precios />
      <Preguntas />
      <Cierre />
    </main>
  );
}

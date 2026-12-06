// Portada de Belleza-Ya: una sola llamada a la acción (el formulario de #probar) hacia la que lleva cada sección.
import { Ambiente } from './components/Ambiente.js';
import { Cierre } from './components/Cierre.js';
import { ComoFunciona } from './components/ComoFunciona.js';
import { Desorden } from './components/Desorden.js';
import { Funciones } from './components/Funciones.js';
import { Hero } from './components/Hero.js';
import { Navegacion } from './components/Navegacion.js';
import { Pagos } from './components/Pagos.js';
import { Pie } from './components/Pie.js';
import { Precios } from './components/Precios.js';
import { Preguntas } from './components/Preguntas.js';
import { useRevelar } from './landing/useRevelar.js';

export function App() {
  useRevelar();
  return (
    <>
      <a className="salto" href="#main">
        Saltar al contenido
      </a>
      <Ambiente />
      <Navegacion />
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
      <Pie />
    </>
  );
}

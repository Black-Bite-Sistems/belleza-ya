import type { ReactNode } from 'react';
import { v } from '../landing/estilo.js';
import { rng } from '../landing/util.js';
import { Neon } from './Neon.js';

export type Entrada = 'aviso' | 'hoja' | 'cuadrar' | 'asentar';

interface Props {
  nivel: 1 | 2;
  texto: string;
  neon: string;
  azul?: boolean;
  entrada: Entrada;
  semilla: number;
  spread?: number;
}

// Titular del hero partido en palabras (y en letras para «cuadrar»). Cada pieza lleva su umbral --th y su
// desplazamiento; el CSS las arma según el --k de la banda. La frase entera va aparte para el lector de pantalla.
export function Titular({ nivel, texto, neon, azul = false, entrada, semilla, spread = 0.45 }: Props) {
  const r = rng(semilla);
  const palabras = texto.split(/\s+/).filter(Boolean);
  const totalLetras = palabras.reduce((s, p) => s + p.length, 0) || 1;
  const paso = entrada === 'asentar' ? 0.11 : 0.09;
  let li = 0;
  const piezas: ReactNode[] = palabras.map((p, wi) => {
    const letras =
      entrada === 'cuadrar'
        ? p.split('').map((ch, ci) => {
            const th = ((li++ / totalLetras) * spread + r() * 0.06).toFixed(3);
            const jx = `${((r() < 0.5 ? -1 : 1) * (18 + r() * 46)).toFixed(0)}px`;
            return (
              <span key={ci} className="c" style={v({ '--th': th, '--jx': jx })}>
                {ch}
              </span>
            );
          })
        : p;
    return (
      <span key={wi}>
        <span className="w" style={v({ '--th': (wi * paso).toFixed(3) })}>
          {letras}
        </span>{' '}
      </span>
    );
  });
  const Etiqueta = nivel === 1 ? 'h1' : 'h2';
  return (
    <Etiqueta className="titular">
      <span className="sr">{`${texto} ${neon}`}</span>
      <span aria-hidden="true">
        {piezas}
        <Neon azul={azul} className="w" style={v({ '--th': (palabras.length * paso).toFixed(3) })}>
          {neon}
        </Neon>
      </span>
    </Etiqueta>
  );
}

// Palabra en letra de tubo de neón: el tubo apagado debajo y el prendido encima. Solo cambia la opacidad del
// prendido (la manejan el scroll en el hero y una animación en el resto), así nunca se anima un filtro.
import type { CSSProperties } from 'react';

interface Props {
  children: string;
  azul?: boolean;
  className?: string;
  style?: CSSProperties | undefined;
}

export function Neon({ children, azul = false, className = '', style }: Props) {
  return (
    <em className={`neon${azul ? ' azul' : ''} ${className}`.trim()} style={style}>
      <span className="off">{children}</span>
      <span className="on" aria-hidden="true">
        {children}
      </span>
    </em>
  );
}

import type { CSSProperties } from 'react';

/** Estilo inline con propiedades personalizadas (--i, --v...), que el tipo CSSProperties de React no admite. */
export function v(props: Record<string, string>): CSSProperties {
  return props as CSSProperties;
}

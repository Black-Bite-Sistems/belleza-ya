// Formulario de interesados. Llega a un WhatsApp: cuando haya número, se abre WhatsApp con el mensaje ya escrito.
// Mientras el número esté vacío, el estado de éxito dice la verdad: es una muestra y no se envía.
// docs/SECURITY_HABEAS_DATA.md: pide autorización de datos personales (Ley 1581 de 2012) y lleva el campo trampa
// _hp_website. No guarda nada: cuando se conecte a la API, el consentimiento se registra en consent_logs.
import { useRef, useState, type FormEvent } from 'react';
import { v } from '../landing/estilo.js';
import { Flecha } from './Iconos.js';

/** Número con indicativo y solo dígitos (573001234567), desde VITE_WHATSAPP_NUMERO. Vacío = página de muestra. */
const WHATSAPP = (import.meta.env.VITE_WHATSAPP_NUMERO ?? '').replace(/\D/g, '');

type Campo = 'nombre' | 'barberia' | 'cel';
type Errores = Partial<Record<Campo | 'acepto', string>>;

const CAMPOS: { id: Campo; etiqueta: string; ejemplo: string; tipo: string; auto: string }[] = [
  { id: 'nombre', etiqueta: 'Tu nombre', ejemplo: 'Andrés', tipo: 'text', auto: 'given-name' },
  { id: 'barberia', etiqueta: 'Tu barbería', ejemplo: 'Barbería La Esquina', tipo: 'text', auto: 'organization' },
  { id: 'cel', etiqueta: 'Tu WhatsApp', ejemplo: '300 123 4567', tipo: 'tel', auto: 'tel-national' },
];

function validar(datos: Record<Campo, string>, acepto: boolean): Errores {
  const e: Errores = {};
  if (!acepto) e.acepto = 'Para seguir, acepta el uso de tus datos.';
  if (datos.nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.';
  if (datos.barberia.trim().length < 2) e.barberia = 'Escribe el nombre de tu barbería.';
  if (datos.cel.replace(/\D/g, '').length !== 10) e.cel = 'Escribe un celular de 10 números.';
  return e;
}

export function Formulario() {
  const [datos, setDatos] = useState<Record<Campo, string>>({ nombre: '', barberia: '', cel: '' });
  const [errores, setErrores] = useState<Errores>({});
  const [acepto, setAcepto] = useState(false);
  const [trampa, setTrampa] = useState('');
  const [exito, setExito] = useState<{ titulo: string; texto: string; url: string } | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  const enviar = (ev: FormEvent<HTMLFormElement>): void => {
    ev.preventDefault();
    const e = validar(datos, acepto);
    setErrores(e);
    const primero = CAMPOS.find((c) => e[c.id]);
    if (primero || e.acepto) {
      document.getElementById(primero ? `f-${primero.id}` : 'f-acepto')?.focus();
      return;
    }
    const nombre = datos.nombre.trim();
    let url = '';
    let texto = 'Esta página todavía es una muestra: tu mensaje no se envió a ningún lado.';
    // un bot llena el campo trampa: no se envía nada (y no se le da ninguna pista)
    if (WHATSAPP && !trampa) {
      const msj = `Hola, soy ${nombre} de ${datos.barberia.trim()}. Quiero probar Belleza-Ya. Mi WhatsApp es ${datos.cel.replace(/\D/g, '')}.`;
      url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msj)}`;
      window.open(url, '_blank', 'noopener');
      texto = 'Se abrió WhatsApp con tu mensaje ya escrito. Solo falta que le des enviar.';
    }
    setExito({ titulo: `Listo, ${nombre}.`, texto, url });
    requestAnimationFrame(() => caja.current?.focus());
  };

  return (
    <>
      <form className="forma rev" style={v({ '--i': '3' })} noValidate onSubmit={enviar} hidden={exito !== null}>
        {CAMPOS.map((c) => (
          <div className={`campo${errores[c.id] ? ' mal' : ''}`} key={c.id}>
            <label htmlFor={`f-${c.id}`}>{c.etiqueta}</label>
            <input
              id={`f-${c.id}`}
              name={c.id}
              type={c.tipo}
              autoComplete={c.auto}
              inputMode={c.id === 'cel' ? 'numeric' : undefined}
              placeholder={c.ejemplo}
              aria-describedby={`e-${c.id}`}
              aria-invalid={errores[c.id] ? true : undefined}
              value={datos[c.id]}
              onChange={(e) => {
                setDatos((d) => ({ ...d, [c.id]: e.target.value }));
                if (errores[c.id]) setErrores((er) => ({ ...er, [c.id]: '' }));
              }}
            />
            <p className="err" id={`e-${c.id}`} role="alert">
              {errores[c.id] ?? ''}
            </p>
          </div>
        ))}
        <div className={`acepto${errores.acepto ? ' mal' : ''}`}>
          <input
            id="f-acepto"
            type="checkbox"
            checked={acepto}
            aria-describedby="e-acepto"
            aria-invalid={errores.acepto ? true : undefined}
            onChange={(e) => {
              setAcepto(e.target.checked);
              if (errores.acepto) setErrores((er) => ({ ...er, acepto: '' }));
            }}
          />
          <label htmlFor="f-acepto">
            Acepto que Belleza-Ya use estos datos solo para escribirme sobre el lanzamiento (Ley 1581 de 2012).
          </label>
          <p className="err" id="e-acepto" role="alert">
            {errores.acepto ?? ''}
          </p>
        </div>
        <div className="trampa" aria-hidden="true">
          <label htmlFor="f-hp">No llenes este campo</label>
          <input id="f-hp" name="_hp_website" type="text" tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
        </div>
        <button className="btn" type="submit">
          Quiero probar Belleza-Ya
          <Flecha />
        </button>
      </form>
      <div className="exito" role="status" tabIndex={-1} hidden={exito === null} ref={caja}>
        {exito && (
          <>
            <strong>{exito.titulo}</strong>
            <p>{exito.texto}</p>
            {exito.url && (
              <a className="btn chico" href={exito.url} target="_blank" rel="noopener">
                Abrir WhatsApp
              </a>
            )}
          </>
        )}
      </div>
    </>
  );
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Número de WhatsApp que recibe el formulario de la portada: indicativo y solo dígitos (573001234567). */
  readonly VITE_WHATSAPP_NUMERO?: string;
  /** URL base de la API REST (ej. http://localhost:4000). Vacía o inalcanzable = modo muestra interactivo. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

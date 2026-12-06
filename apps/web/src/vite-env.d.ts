/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Número de WhatsApp que recibe el formulario de la portada: indicativo y solo dígitos (573001234567). */
  readonly VITE_WHATSAPP_NUMERO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

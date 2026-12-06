import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.VITE_BASE_PATH ?? '/',
  // Un solo .env para todo el monorepo (el de la raíz). Vite solo pasa al navegador las variables VITE_*: los
  // secretos de la API (JWT, Wompi) nunca llegan al cliente.
  envDir: fileURLToPath(new URL('../../', import.meta.url)),
});

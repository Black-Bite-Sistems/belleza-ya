# Belleza-Ya

Plataforma SaaS multi-tenant para **peluquerías, barberías y servicios de belleza a domicilio** creada bajo la organización **Black Byte Sistems** (`Black-Bite-Sistems`).

## Enlaces del Ecosistema

* **Repositorio:** https://github.com/Black-Bite-Sistems/belleza-ya
* **Portal Web (GitHub Pages):** https://black-byte-sistems.github.io/belleza-ya/
* **Tablero:** proyecto "Belleza-Ya — Kanban & Roadmap" de la organización (issues por fase).
* **Documentación Técnica:** [`docs/SPEC.md`](./docs/SPEC.md) · [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/SECURITY_HABEAS_DATA.md`](./docs/SECURITY_HABEAS_DATA.md) · [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md)

## Estructura del Monorepo

```text
belleza-ya/
├── .github/                  # Workflows CI/CD, GitHub Pages, CODEOWNERS y plantillas
├── apps/
│   ├── api/                  # Backend modular TypeScript (Clean Architecture + Anti-bots)
│   └── web/                  # Frontend React 19 + Vite + Tailwind CSS 4 + TypeScript (hoy: portada pública)
│       ├── public/media/     # Video del hero e imágenes fijas (se publican tal cual)
│       └── src/
│           ├── components/   # Una sección de la portada por archivo
│           ├── landing/      # Hooks y utilidades de la portada (scroll, afeitar, entradas)
│           └── styles/landing/  # Tema de Tailwind y estilos por sección
├── packages/
│   └── shared/               # Enums y contratos compartidos (@belleza-ya/shared)
├── infra/
│   ├── docker-compose.yml    # PostgreSQL 16 + entorno local
│   └── db/migrations/        # Esquema SQL con tsrange, Kardex, RLS y Habeas Data
└── docs/                     # Especificación SDD, arquitectura, seguridad y flujo Git
```

## Arranque Rápido en Local

```powershell
copy .env.example .env
npm install
npm run lint
npm run typecheck
npm run test
npm run build
```

Para levantar la API y el Frontend en desarrollo:

```powershell
npm run dev:api
npm run dev:web
```

La portada queda en `http://localhost:5173`. Para verla como en GitHub Pages (con la ruta `/belleza-ya/`):

```powershell
$env:VITE_BASE_PATH = "/belleza-ya/"; npm run build --workspace=@belleza-ya/web
npx --workspace=@belleza-ya/web vite preview --base /belleza-ya/
```

## Portada Pública (`apps/web`)

Página de presentación para dueños de barbería, con una sola llamada a la acción: el formulario de interesados. Detalle funcional en [`docs/SPEC.md`](./docs/SPEC.md) (sección 3) y técnico en [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (sección D).

* **Hero atado al scroll:** una navaja se abre con el scroll (`public/media/hero-scrub.mp4`, 6,5 MB) y cuatro mensajes acompañan el recorrido. En teléfonos, tablets en vertical y con movimiento reducido se muestra una imagen fija y el video no se descarga.
* **Secciones:** el momento interactivo "afeitar el desorden" (mantener presionado), cómo funciona, funciones, pagos (Wompi, Nequi con QR y efectivo), precios (planes Básico y Pro, mensual o anual, con precio por anunciar), preguntas frecuentes y formulario.
* **Tailwind CSS 4:** la paleta y las tipografías están en el `@theme` de `src/styles/landing/index.css` y dan utilidades como `bg-canvas`, `text-crema`, `text-neon-rojo` o `font-display` para las pantallas nuevas.
* **Contenido de ejemplo:** las pantallas, nombres y valores de la portada son ilustrativos (el pie de página lo aclara). El fondo del hero es una imagen generada que se reemplazará por fotos reales.

### Formulario y WhatsApp

El formulario pide nombre, barbería y WhatsApp, exige la autorización de datos (Ley 1581 de 2012) y lleva el campo trampa `_hp_website`. Al enviarlo abre WhatsApp con el mensaje ya escrito hacia el número de `VITE_WHATSAPP_NUMERO`:

* **En local:** ponerlo en el `.env` de la raíz (indicativo y solo dígitos, por ejemplo `573001234567`).
* **En GitHub Pages:** crear la variable del repositorio `VITE_WHATSAPP_NUMERO` en *Settings > Secrets and variables > Actions > Variables*; `pages.yml` la toma al compilar.
* **Sin número:** el formulario funciona como muestra y lo dice al enviarlo: no manda nada a ningún lado.

### Pendiente

* Número de WhatsApp del negocio (variable `VITE_WHATSAPP_NUMERO`).
* Página de Política de Tratamiento de Datos Personales y canal ARCO (issue #8).
* Fotos reales para reemplazar el fondo generado del hero.

## Flujo de Ramas (Estricto)

`feat/*` / `fix/*` ➔ Pull Request a **`development`** ➔ **`qa`** ➔ **`main`** (producción).
Prohibido hacer commits o pushes directos a `main` o `qa`.

`development` está protegida: solo recibe cambios por Pull Request, con el chequeo "Lint, Typecheck, Tests & Build" en verde y la revisión del equipo dueño del código (`CODEOWNERS`). Detalle en [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md).

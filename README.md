# Belleza-Ya

Plataforma SaaS multi-tenant para **peluquerías, barberías y servicios de belleza a domicilio** creada bajo la organización **Black Byte Sistems** (`Black-Bite-Sistems`).

## Enlaces del Ecosistema

* **Repositorio:** https://github.com/Black-Byte-Sistems/belleza-ya
* **Portal Web (GitHub Pages):** https://black-byte-sistems.github.io/belleza-ya/
* **Tablero:** proyecto "Belleza-Ya — Kanban & Roadmap" de la organización (issues por fase).
* **Documentación Técnica:** [`docs/SPEC.md`](./docs/SPEC.md) · [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/SECURITY_HABEAS_DATA.md`](./docs/SECURITY_HABEAS_DATA.md) · [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md)

## Estructura del Monorepo

```text
belleza-ya/
├── .github/                  # Workflows CI/CD, GitHub Pages, CODEOWNERS y plantillas
├── apps/
│   ├── api/                  # Backend modular TypeScript (Clean Architecture + Anti-bots)
│   └── web/                  # Frontend React 19 + Vite + Tailwind CSS 4 + TypeScript (PWA: portada, reservas y panel)
│       ├── public/           # Manifiesto PWA, Service Worker y media del hero
│       └── src/
│           ├── components/   # Portada, panel cliente (#/reservar) y panel barbero/dueño (#/barbero)
│           ├── pages/        # Vistas SPA mobile-first
│           ├── services/     # Cliente API + modo muestra interactivo
│           ├── landing/      # Hooks y utilidades de la portada (scroll, afeitar, entradas)
│           └── styles/landing/  # Tema de Tailwind (@theme) y estilos por sección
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

## Portada y Paneles Operativos (`apps/web`)

* **Portada (`#/`):** página de presentación para dueños de barbería, con una sola llamada a la acción: el formulario de interesados. Detalle funcional en [`docs/SPEC.md`](./docs/SPEC.md) y técnico en [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).
* **Panel del Cliente (`#/reservar` y `#/b/:slug`):** selección multi-tenant de negocio, servicios, barberos activos ese día (incluyendo al dueño si también motila), horarios libres en tiempo real, tarjeta de fidelidad `5 + 1`, pago Wompi / Nequi QR / efectivo y consentimiento Ley 1581.
* **Panel del Barbero y Dueño (`#/barbero`):** gestión de quién motila hoy y turnos diarios, bloqueos en silla (walk-ins/almuerzo), cierre de caja con productos extra y propina, descuento automático de cobros en Nequi personal y PWA instalable en celular.

## Visión de Escalabilidad y Expansión Regional

1. **Multi-Vertical desde un Solo Frontend y Base Compartida:** la arquitectura multi-tenant (`tenant_id` + PostgreSQL RLS) aplica sin reescribir el núcleo a **barberías, estudios de maquillaje y uñas, spas, estudios de tatuajes y peluquerías caninas**. Cada comercio personaliza su logo, catálogo y una paleta curada sin duplicar frontends.
2. **Extensibilidad por Comercio sin Alterar el Esquema (`JSONB`):** para necesidades particulares de un negocio específico (campos adicionales de ficha técnica, alergias, reglas de agenda o branding), se emplean columnas `JSONB` en PostgreSQL sin romper ni imponer cambios rígidos a los demás inquilinos.
3. **Módulo de Logística y Domicilios ("Tipo Rappi"):** fase 2 orientada a servicios en casa (manicure, pedicure, maquillaje) y despacho de productos cosméticos o naturistas, conectada directamente con el Kardex de inventario y el cuadre de caja.
4. **Empaquetado Multiplataforma (PWA, APK Android y Tauri `.exe`):** el mismo código React + Vite corre en navegador, se instala como PWA en teléfonos, puede empaquetarse como APK para Android y como ejecutable de escritorio ligero mediante **Tauri (Rust)** para locales con computador en recepción.
5. **Suscripciones y Respaldo de Cobros:** las membresías validan estado en servidor (`trial` ➔ `active` ➔ `past_due` ➔ `suspended`) bloqueando el panel operativo al vencer sin borrar datos; como Wompi y Nequi depositan directo al comercio, el dueño siempre conserva respaldo en su cuenta bancaria/Wompi incluso si su suscripción expiró.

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

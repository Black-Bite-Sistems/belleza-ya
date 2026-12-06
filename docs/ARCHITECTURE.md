# Arquitectura Técnica — Belleza-Ya

## 1. Stack Base
* **Base de Datos:** PostgreSQL 16 (`btree_gist` + `tsrange` + Row-Level Security).
* **Backend (`apps/api`):** Node.js + TypeScript + Express bajo capas limpias (`config/`, `domain/`, `interfaces/`), extensible hacia módulos completos de aplicación e infraestructura.
* **Frontend (`apps/web`):** React 19 + Vite + Tailwind CSS 4 + TypeScript, compilable para GitHub Pages y Nginx. Hoy contiene la portada pública; la PWA de reservas, agenda y caja (issue #9) se construye sobre la misma base.
* **Contratos (`packages/shared`):** única fuente de verdad para Enums y DTOs entre API y Web.

## 2. Decisiones Críticas de Ingeniería

### A. Aislamiento Multi-Tenant en Profundidad y Turnos Diarios
* Todas las tablas operativas contienen `tenant_id`.
* Además de la verificación estricta en el middleware JWT (`req.auth.tenantId`), las migraciones `0002_operations_kardex_security.sql` y `0003_daily_roster_blocks_and_rls.sql` activan **Row-Level Security (RLS)** en todas las tablas usando `current_setting('app.current_tenant_id', true)`.
* Los dueños (`owner`) cuentan con el campo `can_accept_appointments` para habilitarse como barberos activos dentro de `staff_daily_rosters` (quién motila cada fecha) y `staff_blocks` (bloqueos puntuales por walk-in o almuerzo con `EXCLUDE USING gist`).
* `apps/api` usa Ports & Adapters (`IBarberStore`): ejecuta `PostgresStore` cuando existe `DATABASE_URL` o `MemoryStore` aislado por tenant en desarrollo/CI sin servidor PostgreSQL externo.

### B. Prevención de Cruces de Horario (Race Conditions)
* Los bloques disponibles nunca se pre-almacenan; se calculan dinámicamente (`apps/api/src/domain/slots.ts`).
* Las restricciones `EXCLUDE USING gist` sobre `appointments` y `staff_blocks` garantizan a nivel de motor de base de datos que dos clientes jamás reserven la misma hora para el mismo barbero ni sobre un bloqueo manual.

### C. Webhooks de Wompi e Idempotencia
* El frontend nunca confirma una cita pagada por su cuenta.
* El backend verifica la firma criptográfica (`WOMPI_EVENTS_SECRET`) en `POST /api/v1/webhooks/wompi` y usa `idempotency_keys` para evitar cobros o acreditaciones duplicadas.

### D. Portada Pública (`apps/web`)
* **Estructura:** `src/components/` (una sección por archivo), `src/landing/` (hooks y utilidades de la portada) y `src/styles/landing/` (estilos por sección). El video y las imágenes del hero viven en `public/media/` y se publican tal cual.
* **Tailwind CSS 4:** la paleta y las tipografías están en el `@theme` de `src/styles/landing/index.css` y generan utilidades (`bg-canvas`, `text-crema`, `font-display`...) para las pantallas nuevas. La coreografía de la portada va en la capa `components`, porque depende de variables que escribe el scroll (`--k`, `--p`, `--d`).
* **Hero atado al scroll (`useHeroScrub`):** el video se descarga como Blob con un anillo de progreso (corta a los 20 s sin datos), los saltos de `currentTime` nunca se superponen, la interpolación está normalizada al tiempo real y descansa al llegar, y el DOM solo se escribe cuando algo cambia. Video codificado con un keyframe cada 8 cuadros (`-g 8`) para que cada posición del scroll salte limpio.
* **Hero fijo:** con cinco condiciones (pantallas de hasta 720 px, tablets y pantallas táctiles en vertical, teléfonos de lado y movimiento reducido) se muestra una imagen fija y el video no se descarga. Las cinco condiciones están escritas igual en `hero.css` y en `useHeroScrub.ts` y se reevalúan en vivo.
* **Accesibilidad:** navegación con enlace para saltar al contenido, encabezados reales, el video decorativo fuera del lector de pantalla, foco visible, áreas táctiles de 44 px y movimiento reducido respetado en las dos direcciones con la página abierta.
* **Rutas:** todo archivo de `public/` se pide con `import.meta.env.BASE_URL`, porque GitHub Pages sirve el sitio en `/belleza-ya/`.
* **Configuración:** Vite lee el `.env` de la raíz del monorepo (`envDir`) y solo pasa al navegador las variables `VITE_*`. La portada usa `VITE_WHATSAPP_NUMERO` (número que recibe el formulario); en GitHub Pages llega desde la variable del repositorio del mismo nombre.
* **Contratos:** los planes de la sección de precios salen de `MembershipPlanCode` y `BillingInterval` de `@belleza-ya/shared`, la misma fuente que usa la API.

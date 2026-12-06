# Flujo Git, Equipos y CI/CD — Black Byte Sistems

## 1. Organización y Equipos (`Black-Bite-Sistems`)
* **`@Black-Bite-Sistems/developers`:** equipo general con acceso al repositorio y gobierno `.github/`.
* **`@Black-Bite-Sistems/backend`:** revisión obligatoria (`CODEOWNERS`) en `apps/api/` e `infra/db/`.
* **`@Black-Bite-Sistems/frontend`:** revisión obligatoria (`CODEOWNERS`) en `apps/web/`.

## 2. Estrategia de 3 Ramas Estrictas
1. **`development`:** rama de integración diaria (recibe PRs desde `feat/*`, `fix/*`, `docs/*`).
2. **`qa`:** rama de staging/pruebas integrales (recibe PRs desde `development`).
3. **`main`:** rama estable de producción (recibe PRs desde `qa` tras aprobación y CI en verde).

## 3. Pipelines Automatizados (`.github/workflows/`)
* **`ci.yml`:** ejecuta `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` y validación de `infra/docker-compose.yml` en cada push/PR.
* **`pages.yml`:** compila `apps/web` con `VITE_BASE_PATH=/belleza-ya/` y lo publica automáticamente en GitHub Pages al fusionar cambios a `main`. Los archivos de `apps/web/public/media/` (video del hero de 6,5 MB e imágenes fijas) se publican tal cual.
* **`cd-qa.yml`:** genera y valida el artefacto de despliegue de staging cuando entra código a `qa`.
* **`cd-production.yml`:** verifica el paquete de producción en el entorno protegido `production` al llegar código a `main`.

# Flujo Git, Equipos y CI/CD — Black Byte Sistems

## 1. Organización y Equipos (`Black-Bite-Sistems`)
* **`@Black-Bite-Sistems/developers`:** equipo general con acceso al repositorio y gobierno `.github/`.
* **`@Black-Bite-Sistems/backend`:** revisión obligatoria (`CODEOWNERS`) en `apps/api/` e `infra/db/`.
* **`@Black-Bite-Sistems/frontend`:** revisión obligatoria (`CODEOWNERS`) en `apps/web/`.

## 2. Estrategia de 3 Ramas y Escalado Automatizado
1. **`development`:** rama de integración diaria (recibe PRs desde `feat/*`, `fix/*`, `docs/*`).
2. **`qa`:** rama de staging/pruebas integrales (recibe PR automatizado desde `development` cuando `CI` pasa en verde).
3. **`main`:** rama estable de producción (recibe PR automatizado desde `qa` cuando tanto `CI` como `CD — QA Staging Pipeline` pasan en verde).

## 3. Pipelines Automatizados (`.github/workflows/`)
* **`ci.yml`:** ejecuta `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test` (incluyendo pruebas de `.github/scripts/`), `npm run build` y validación de `infra/docker-compose.yml` en cada push/PR.
* **`auto-approve-merge.yml`:** aprueba y fusiona PRs hacia `development` si tienen label `automerge` o pertenecen a `vars.AUTO_MERGE_SOURCE_USER` tras `CI` en verde.
* **`promote-dev-to-qa.yml`:** al pasar `CI` en `development`, abre PR `development` ➔ `qa` con `GITHUB_TOKEN`, verifica el check y fusiona con `PR_AUTOMATION_TOKEN` (preservando historial `--merge`).
* **`cd-qa.yml`:** valida y empaqueta el artefacto de staging al entrar código a `qa`.
* **`promote-qa-to-main.yml`:** al pasar `CD — QA Staging Pipeline` y `CI` en `qa`, abre PR `qa` ➔ `main` y lo fusiona automáticamente (o lo deja listo para revisión manual si `vars.REQUIRE_PROD_APPROVAL == 'true'`).
* **`cd-production.yml` y `pages.yml`:** verifican el release final en `main` y despliegan `apps/web` en GitHub Pages.

## 4. Secreto Requerido para Escalado Protegido
* **`PR_AUTOMATION_TOKEN`** (en *Settings → Secrets and variables → Actions*): PAT con permisos `repo` y `workflow` de un mantenedor miembro de `@Black-Bite-Sistems/developers`, `backend` y `frontend` para aprobar PRs generados por `github-actions[bot]` y disparar los workflows de `qa` y `main`.
* Variables opcionales:
  * `REQUIRE_PROD_APPROVAL=true` si desean frenar el merge final `qa` ➔ `main` para aprobación humana manual.
  * `AUTO_MERGE_SOURCE_USER=<usuario>` para auto-aprobar PRs hacia `development` de un usuario de confianza.

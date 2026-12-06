# Belleza-Ya

Plataforma SaaS multi-tenant para **peluquerías, barberías y servicios de belleza a domicilio** creada bajo la organización **Black Byte Sistems** (`Black-Bite-Sistems`).

## Enlaces del Ecosistema

* **Repositorio:** https://github.com/Black-Bite-Sistems/belleza-ya
* **Portal Web (GitHub Pages):** https://black-bite-sistems.github.io/belleza-ya/
* **Documentación Técnica:** [`docs/SPEC.md`](./docs/SPEC.md) · [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/SECURITY_HABEAS_DATA.md`](./docs/SECURITY_HABEAS_DATA.md) · [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md)

## Estructura del Monorepo

```text
belleza-ya/
├── .github/                  # Workflows CI/CD, GitHub Pages, CODEOWNERS y plantillas
├── apps/
│   ├── api/                  # Backend modular TypeScript (Clean Architecture + Anti-bots)
│   └── web/                  # Portada React + Vite + Tailwind CSS 4 + TypeScript (GitHub Pages)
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

## Flujo de Ramas (Estricto)

`feat/*` / `fix/*` ➔ Pull Request a **`development`** ➔ **`qa`** ➔ **`main`** (producción).
Prohibido hacer commits o pushes directos a `main` o `qa`.

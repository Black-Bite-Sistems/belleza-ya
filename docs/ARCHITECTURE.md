# Arquitectura Técnica — Belleza-Ya

## 1. Stack Base
* **Base de Datos:** PostgreSQL 16 (`btree_gist` + `tsrange` + Row-Level Security).
* **Backend (`apps/api`):** Node.js + TypeScript + Express bajo capas limpias (`config/`, `domain/`, `interfaces/`), extensible hacia módulos completos de aplicación e infraestructura.
* **Frontend (`apps/web`):** React 19 + Vite + TypeScript (PWA), compilable para GitHub Pages y Nginx.
* **Contratos (`packages/shared`):** única fuente de verdad para Enums y DTOs entre API y Web.

## 2. Decisiones Críticas de Ingeniería

### A. Aislamiento Multi-Tenant en Profundidad
* Todas las tablas operativas contienen `tenant_id`.
* Además del filtro en middleware a partir del JWT autenticado, `0002_operations_kardex_security.sql` activa **Row-Level Security (RLS)** usando `current_setting('app.current_tenant_id', true)` para impedir fugas entre comercios incluso ante consultas SQL directas.

### B. Prevención de Cruces de Horario (Race Conditions)
* Los bloques disponibles nunca se pre-almacenan; se calculan en tiempo real.
* La restricción `EXCLUDE USING gist (tenant_id WITH =, staff_id WITH =, slot_range WITH &&) WHERE (status IN ('pending', 'confirmed'))` garantiza a nivel de motor de base de datos que dos clientes jamás reserven el mismo segundo para el mismo especialista.

### C. Webhooks de Wompi e Idempotencia
* El frontend nunca confirma una cita pagada por su cuenta.
* El backend verifica la firma criptográfica (`WOMPI_EVENTS_SECRET`) en `POST /api/v1/webhooks/wompi` y usa `idempotency_keys` para evitar cobros o acreditaciones duplicadas.

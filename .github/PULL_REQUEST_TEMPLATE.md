## Resumen del cambio
- Qué problema resuelve o qué historia de usuario implementa:

## Flujo de Ramas
- [ ] Este PR apunta a `development` (desde `feat/*` o `fix/*`) o sigue la promoción `development` → `qa` → `main`.
- [ ] No contiene pushes directos a `main` ni credenciales quemadas (`.env`, llaves Wompi, tokens).

## Calidad y Seguridad
- [ ] `npm run lint`, `npm run typecheck`, `npm run test` y `npm run build` pasan en verde.
- [ ] Archivos nuevos o editados cumplen modularidad SRP (<200 líneas).
- [ ] Mutaciones protegidas con validación en frontera, idempotencia y mitigación anti-bot (honeypot + rate limit).
- [ ] Cambios de esquema/API actualizan la documentación en `docs/`.

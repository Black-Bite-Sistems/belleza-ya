# Especificación Funcional — Belleza-Ya (SDD)

## 1. Visión del Producto

Belleza-Ya digitaliza la operación diaria de **barberías, peluquerías y comercios de belleza** (grandes o pequeños) bajo un modelo **SaaS por membresía** (`Básico` y `Pro`, mensual o anual), y prepara la expansión hacia un **marketplace con domicilios tipo Rappi** para manicure, pedicure, cosmética y tiendas naturistas.

## 2. Fases de Entrega

### Fase 1 — MVP Comercios en Local + Membresías SaaS
1. **Agenda Dinámica sin Cruces:** cálculo de bloques libres según jornada del especialista menos bloqueos manuales y citas activas (`tsrange` con `EXCLUDE USING gist` en PostgreSQL 16).
2. **Reserva Sin Fricción + Pagos:** enlace propio por negocio (`bellezaya.com/<slug>`), opción de pago en línea (**Wompi** con webhook firmado) o pago en efectivo en sitio (con opción de abono mínimo y protección anti-bot).
3. **Operación en Silla & Caja:** registro de walk-ins, venta de productos adicionales al cierre y cálculo automático de comisiones por barbero/producto.
4. **Kardex de Inventario & Snapshots:** tabla inmutable `inventory_movements` (`entry`, `sale`, `adjustment`) y congelación de `unit_sale_cents`, `unit_cost_cents` y `commission_bps_snapshot` en `invoice_items`.
5. **Tarjeta de Fidelidad 5 + 1:** acumulación por teléfono dentro de cada tenant; 5 servicios completados habilitan el 6.º corte gratis mediante `loyalty_transactions` y validación OTP/PIN en silla para evitar suplantación.
6. **Suscripciones SaaS:** gestión de planes (`plans` / `subscriptions`) con límites configurables en base de datos.

### Fase 2 — Marketplace & Domicilios ("Tipo Rappi")
1. Catálogo unificado de comercios (salones, manicure/pedicure a domicilio, distribuidoras de belleza y tiendas naturistas).
2. Gestión de cobertura geográfica, tarifas de envío y estados de domicilio (`requested` ➔ `assigned` ➔ `in_transit` ➔ `delivered`).
3. Liquidación transparente separando valor del servicio/producto, costo de domicilio y comisión de plataforma.

# Especificación Funcional — Belleza-Ya (SDD)

## 1. Visión del Producto

Belleza-Ya digitaliza la operación diaria de **barberías, peluquerías y comercios de belleza** (grandes o pequeños) bajo un modelo **SaaS por membresía** (`Básico` y `Pro`, mensual o anual), y prepara la expansión hacia un **marketplace con domicilios tipo Rappi** para manicure, pedicure, cosmética y tiendas naturistas.

## 2. Fases de Entrega

### Fase 1 — MVP Comercios en Local + Membresías SaaS
1. **Roles Operativos del Negocio:**
   * **Dueño / Barbero Principal (`owner`):** administra la barbería, define porcentajes de comisión por servicio/producto, activa quiénes motilan cada día (`staff_daily_rosters`) y puede habilitarse a sí mismo (`can_accept_appointments = true`) para recibir citas y atender en silla.
   * **Barberos Ayudantes (`staff`):** consultan su agenda del día, bloquean espacios manuales (walk-in o almuerzo), cobran citas agregando productos/propina y revisan sus comisiones.
   * **Cliente Final:** agenda desde el enlace propio (`#/b/<slug>`) sin crear cuenta, solo con nombre y celular de 10 dígitos.
2. **Agenda Dinámica sin Cruces:** cálculo de bloques libres según turno diario del especialista menos bloqueos manuales (`staff_blocks`) y citas activas (`tsrange` con `EXCLUDE USING gist` en PostgreSQL).
3. **Reserva Sin Fricción + Pagos:** enlace propio por negocio, pago en línea (**Wompi** opcional con webhook firmado), **Nequi con QR** (cuenta del negocio o personal del barbero, descontándose este último de su comisión) o efectivo en sitio.
4. **Operación en Silla & Caja:** registro de walk-ins, venta de productos adicionales al cierre y cálculo automático de comisiones por barbero/producto.
5. **Kardex de Inventario & Snapshots:** tabla inmutable `inventory_movements` (`entry`, `sale`, `adjustment`) y congelación de `unit_sale_cents`, `unit_cost_cents` y `commission_bps_snapshot` en `invoice_items`.
6. **Tarjeta de Fidelidad 5 + 1:** acumulación por teléfono dentro de cada tenant; 5 servicios completados habilitan el 6.º corte gratis mediante `loyalty_transactions` y validación OTP/PIN o aplicación directa por el barbero en silla.
7. **Suscripciones SaaS y PWA Móvil:** gestión de planes (`plans` / `subscriptions`) e interfaz mobile-first instalable (PWA / empaquetado Android APK).

### Fase 2 — Marketplace & Domicilios ("Tipo Rappi")
1. Catálogo unificado de comercios (salones, manicure/pedicure a domicilio, distribuidoras de belleza y tiendas naturistas).
2. Gestión de cobertura geográfica, tarifas de envío y estados de domicilio (`requested` ➔ `assigned` ➔ `in_transit` ➔ `delivered`).
3. Liquidación transparente separando valor del servicio/producto, costo de domicilio y comisión de plataforma.

## 3. Portada Pública (GitHub Pages)

Página de presentación para dueños de barbería. Una sola llamada a la acción: el formulario de interesados.

1. **Hero:** una navaja se abre con el scroll dentro de una barbería de noche (neón rojo y azul) y cuatro mensajes acompañan el recorrido: agenda, caja y comisiones, y el cierre "Corta el desorden".
2. **Momento interactivo:** el visitante mantiene presionado un botón y la navaja "afeita" un tablero de mensajes y papelitos hasta dejar la agenda y la caja en orden.
3. **Secciones:** cómo funciona (3 pasos), funciones (agenda sin cruces, caja, comisiones, inventario, fidelidad 5 + 1, reportes con snapshots), pagos (Wompi, Nequi con QR y efectivo directo al comercio), precios (planes Básico y Pro, mensual o anual, con precio **por anunciar**), preguntas frecuentes y formulario.
4. **Formulario:** nombre, barbería y WhatsApp, con autorización de datos (Ley 1581). Con el número del negocio configurado (`VITE_WHATSAPP_NUMERO`) abre WhatsApp con el mensaje escrito; sin número avisa que es una muestra y no envía nada.
5. **Contenido de ejemplo:** las pantallas, nombres y valores de la portada son ilustrativos y el pie de página lo aclara. El fondo del hero es una imagen generada que se reemplazará por fotos reales.

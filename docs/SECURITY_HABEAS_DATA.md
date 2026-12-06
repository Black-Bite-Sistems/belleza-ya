# Seguridad, Anti-Bots y Cumplimiento Legal (Colombia)

## 1. Blindaje Anti-Bots en Endpoints de Mutación
* **Honeypot Invisible (`_hp_website`):** cualquier formulario que llegue con valor en este campo es rechazado inmediatamente con `400 Bad Request` antes de tocar base de datos o inventario.
* **Rate Limiting por IP:** limita solicitudes de mutación por ventana de tiempo (`429 Too Many Requests`) para mitigar ataques de *Denial of Inventory* mediante citas falsas en efectivo.
* **Cabeceras Defensivas y Bloqueo de Escáneres:** rechaza firmas conocidas (`sqlmap`, `nikto`, `masscan`, `wpscan`) con `403 Forbidden` y aplica `nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy`.

## 2. Cumplimiento Legal — Ley 1581 de 2012 (Habeas Data)
* Todo registro de cliente almacena prueba auditable de consentimiento en `consent_logs` (`policy_version`, `accepted_ip`, `accepted_at`).
* Se debe exponer Política de Tratamiento de Datos Personales y canal para derechos ARCO (acceso, rectificación, cancelación/supresión, salvo obligación tributaria de retención).

## 3. Reglas con Wompi y Comercios Formales vs Independientes
* Con pasarela Wompi no se habilitan comercios ilícitos ni subadquirencia sin respaldo KYC/SARLAFT.
* La tabla `tenants` clasifica cada comercio en `formal_juridica`, `formal_natural` o `independiente` para conectar su propia cuenta Wompi verificada o limitar recaudo digital según verificación documental.

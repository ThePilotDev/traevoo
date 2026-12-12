# Correos de Traevoo

## Proveedor

Correo transaccional con **Resend** (`functions/api/mail/send.js`). Es una llamada HTTP, sin SDK, y encaja con Pages Functions.

Variables en Cloudflare Pages (producción y staging):

```bash
npx wrangler pages secret put RESEND_API_KEY --project-name traevoo
npx wrangler pages secret put MAIL_FROM --project-name traevoo        # "Traevoo <hola@traevoo.com>"
npx wrangler pages secret put MAIL_REPLY_TO --project-name traevoo    # "soporte@traevoo.com"
```

Sin `RESEND_API_KEY` el endpoint no falla: registra el correo como `sin-proveedor` y responde 202.

## Dominio y autenticación

En Resend → Domains, añade `traevoo.com` y crea estos registros DNS:

| Tipo | Nombre | Valor |
|---|---|---|
| TXT | `@` | `v=spf1 include:_spf.resend.com ~all` |
| TXT | `resend._domainkey` | (lo entrega Resend para DKIM) |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@traevoo.com; adkim=r; aspf=r` |
| CNAME | `em.traevoo.com` | (return-path que entrega Resend) |

SPF: una sola línea por dominio; si ya existe una, se **fusiona** (no se añade otra).
DKIM: la clave la genera Resend, no se inventa.
DMARC: empezar en `p=none`, revisar reportes una semana y pasar a `p=quarantine`.

El correo corporativo (`hola@traevoo.com`) va aparte: Google Workspace o Zoho Mail, con su propio MX.

## Plantillas

`welcome · verify · reset · order_received · payment_confirmed · purchase_confirmed · in_transit · in_venezuela · distribution · delivered · incident · cancelled · refunded`

Todas comparten la misma maqueta: fondo marfil, tarjeta blanca, tipografía de sistema, tablas (responsive en móvil), bloque de pedido con artículos y total en US$ y Bs, y botón al sitio. No usan imágenes externas para no caer en spam.

## Cuándo se envían

| Evento | Plantilla |
|---|---|
| Pedido creado | `order_received` |
| Admin confirma pago | `payment_confirmed` |
| Línea → comprado | `purchase_confirmed` |
| Línea → en-tránsito | `in_transit` |
| Línea → recibido | `in_venezuela` |
| Línea → inspeccionado | `distribution` |
| Línea → entregado | `delivered` |
| Línea → incidencia | `incident` |
| Línea → cancelado | `cancelled` |
| Reembolso | `refunded` (manual) |
| Registro | `welcome` (Supabase envía verificación aparte) |

Verificación de cuenta y recuperación de contraseña las envía Supabase. Para usar plantillas propias hay que configurar SMTP propio en Supabase → Authentication → SMTP (usa las credenciales de Resend).

## Reintentos y fallos

Cada envío se registra en `mail_log` (plantilla, destinatario, estado, intentos, error). El endpoint reintenta **3 veces** con espera creciente. Lo que quede en `fallido` se puede reintentar:

```bash
node supabase/mail-retry.mjs
```

## Marketing separado

- Los correos de pedido son transaccionales: no llevan baja.
- Las novedades llevan enlace de baja con token: `GET /api/mail/unsubscribe?token=…` marca `unsubscribed_at` en `newsletter`.
- Un correo de marketing **nunca** se envía a quien tenga `unsubscribed_at`.

## Pendiente (acordado)

- [ ] **API key de Resend**: el usuario la entregará. Mientras falte, los envíos quedan registrados como `sin-proveedor` y no salen.
- [ ] **DNS del dominio**: SPF, DKIM, DMARC y CNAME de retorno (se configuran en el registrador, no en el repo).
- [ ] **Envío de campañas de marketing**: se hará desde Resend con audiencias, no desde la app. Aquí solo viven la tabla, el token de baja y la separación transaccional/marketing.
- [ ] **`welcome` y `reset` conectadas**: la plantilla `welcome` existe pero no se dispara al registrarse. Se decide cuando se defina si el alta la gestiona Supabase o la app.
- [ ] **SMTP propio en Supabase** para verificación y recuperación con la marca (usa credenciales de Resend).

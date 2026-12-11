# AGENTS.md — Traevoo

Instrucciones para cualquier agente que trabaje en este repositorio.
Si algo contradice este archivo, gana este archivo. Si algo contradice `BRAND.md`, gana `BRAND.md`.

---

## 1. Contexto

Traevoo es una tienda online venezolana, independiente, de catálogo curado. Vende productos importados con precio final en bolívares (tasa BCV del día) y dos servicios de entrega propios: **Traevoo Express** y **Traevoo Smart**.

- **Stack:** HTML + CSS + JavaScript planos. Sin frameworks, sin bundler, sin dependencias en el front.
- **Servidor local:** `node serve.mjs` → `http://localhost:4173`.
- **Persistencia de la demo:** `localStorage` (`traevoo.state.v1`).
- **Panel interno:** `#/admin`. En producción va detrás de autenticación.
- **Documentos:** `BRAND.md` (marca), `CONCEPTO.md` (negocio), `PROVEEDORES.md` (interno), `README.md` (técnico).

---

## 2. Reglas de marca (no negociables)

1. **Lema exacto, sin excepciones:** *Lo difícil de encontrar, más fácil de comprar.*
   No se traduce, no se acorta, no se cambia por otro. Va en el `<title>`, en el footer y en las piezas de marca.
2. **Nombre:** `traevoo` en el logotipo (minúsculas), `Traevoo` en el texto.
3. **Nunca** uses estas palabras en la interfaz pública: *courier, casillero, aéreo, marítimo, encomienda, intermediario, importación, tarifa por kilo, eBay, marketplace, dropshipping*.
4. **Sí** puedes decir: *importado, bajo pedido, disponibilidad limitada, entrega Express o Smart*.
5. **No inventes** reseñas, testimonios, ventas, descuentos, urgencias ni unidades disponibles. Si no está comprobado, no se publica.
6. **No inventes** marcas ni modelos: la foto y el nombre deben corresponder al mismo producto.
7. **No prometas** inventario local. `Entrega inmediata` solo con stock físico en Venezuela; `Traevoo Now` permanece deshabilitado hasta entonces.

---

## 3. Identidad visual

- **Isotipo:** la T de brazo azul (`brand/isotype.svg`). **Prohibido** volver a la chispa de cuatro puntas o dibujar un logo nuevo sin pedido explícito.
- **Logotipo:** siempre un archivo de `brand/`. Nunca recompongas el logo escribiendo el nombre con otra tipografía.
- **Paleta:** marfil `#F7F4EE`, carbón `#15171A`, azul `#5B79E6`, azul claro `#A8BCF5`, cielo `#DDE6F7`, arena `#EFEAE1`. Proporción 70/20/10.
- **Tipografía:** Fraunces (titulares, peso 300, itálica para énfasis) + Inter Tight (interfaz) + JetBrains Mono (datos: pedido, tasa).
- **Formas:** radios 2 px (imágenes/tarjetas) y 3 px (botones/campos). Sin degradados, sin glassmorphism, sin sombras salvo en modales.
- **Composición:** secciones numeradas (`01`, `02`…), regla de 1 px arriba, mucho aire, foto grande.
- **Prohibido:** sellos, códigos de barras, maletas, aviones, rayas de correo aéreo, cintas de "envío", iconos de casillero.

Todo el detalle está en `BRAND.md`.

---

## 4. Convenciones de código

- **JS:** un archivo por responsabilidad (`config`, `data`, `fx`, `store`, `ui`, `views`, `app`), namespace `window.ML`, sin módulos ES (debe funcionar con `file://`).
- **Nada de dependencias nuevas** en el front. Si hace falta una librería, se justifica y se consulta.
- **CSS:** variables en `:root`, clases en kebab-case con bloque (`card__media`, `pdp__price`), sin `!important` salvo casos documentados.
- **Markup:** español, `aria-label` en botones con icono, `alt` descriptivo, `loading="lazy"` en imágenes fuera del primer viewport.
- **Precios:** siempre `price` = precio de venta final. `cost` es interno y **nunca** se renderiza en la tienda.
- **Estados:** `availability` ∈ `inmediata | limitada | bajo-pedido | agotado`. No agregues estados nuevos sin actualizar `ML.AVAIL`.
- **Fechas y moneda:** `es-VE`, Bs con separador de miles, tasa con dos decimales.

---

## 5. Dónde tocar cada cosa

| Qué | Archivo |
|---|---|
| Marca, lema, contacto, tasa, entregas, pagos, cupón | `assets/js/config.js` |
| Catálogo, categorías, colecciones | `assets/js/data.js` |
| Cálculo de tasa y bloqueo | `assets/js/fx.js` |
| Carrito, pedidos, solicitudes, cuenta | `assets/js/store.js` |
| Iconos, formato, modales, toasts | `assets/js/ui.js` |
| Pantallas y copy | `assets/js/views.js` |
| Rutas y acciones | `assets/js/app.js` |
| Sistema visual | `assets/css/styles.css` |
| Cabecera, footer, tabbar, metadatos | `index.html` |
| Logo, iconos, plantillas | `brand/` |

---

## 6. Antes de dar algo por terminado

1. `node --check` en cada archivo JS tocado.
2. `node tools/test.mjs` (requiere Edge con `--remote-debugging-port=9222`): deben pasar las 16 comprobaciones, incluida la que verifica que no aparezca lenguaje de intermediación.
3. `node tools/test-supabase.mjs`: catálogo, pedido, seguimiento, solicitud y newsletter contra la base real.
4. `npm run backup` y `node supabase/restore.mjs --file=… --schema=restore_test`: el backup debe restaurar con conteos idénticos.
5. `node tools/check-live.mjs https://traevoo.pages.dev/` y la misma comprobación contra staging.
6. Revisar a 1440, 1024, 768 y 390 px. Sin scroll horizontal.
7. Comprobar que el lema y el logo nuevos siguen intactos.
8. Si cambiaste copy público, revisa que no haya promesas no verificables.

---

## 7. Prohibiciones

- Exponer `cost`, márgenes, proveedores o enlaces internos en la tienda o en una API pública.
- Publicar el panel `#/admin` sin autenticación en producción.
- Añadir reseñas, valoraciones o testimonios inventados.
- Usar imágenes de stock que no correspondan al producto.
- Cambiar el lema, el isotipo o la paleta sin pedido explícito.
- Introducir un servicio de pago obligatorio sin autorización.

---

## 8. Checklist de identidad (estado)

- [x] Logotipo principal y versiones alternativas (`brand/logo-*.svg`)
- [x] Isotipo, favicon e iconos PWA (`brand/isotype.svg`, `brand/icons/`, `manifest.webmanifest`)
- [x] Paleta y sistema tipográfico (`BRAND.md` §3–4, tokens en `styles.css`)
- [x] Sistema de diseño y componentes (`styles.css`, `ui.js`)
- [x] Identidad editorial premium y personalidad comercial (`BRAND.md` §5)
- [x] Responsive móvil, tablet y escritorio (`styles.css` §responsive)
- [x] Plantillas para redes (`brand/social/`, generador en `brand/render.html`)
- [x] Sin identidad ni terminología de courier (verificado por `tools/test.mjs`)

## 9. Operación

- [x] Backups automáticos y restauración probada (`supabase/backup.mjs`, `restore.mjs`, workflow diario)
- [x] Entornos separados (producción y staging en Cloudflare Pages, `env/*.js`)
- [x] Almacenamiento de imágenes (bucket `products` público, escritura solo admin)
- [x] Variables de entorno y secretos (`.env`, `.env.example`, GitHub Secrets)
- [x] Tareas programadas y cola (`jobs`, `pg_cron`)
- [x] Logs y monitoreo de errores (`client_errors`, `telemetry.js`, `rpc/health`)
- [x] Despliegue automático y rollback (`.github/workflows/deploy.yml`, `tools/rollback.mjs`)

## 10. Cuentas

- [x] Registro con correo y contraseña (nombre, cédula, teléfono, agencia, términos)
- [x] Inicio de sesión con Google (OAuth real en los dos proyectos)
- [x] Verificación de correo (Supabase + reenvío desde la app)
- [x] Recuperación y restablecimiento de contraseña
- [x] Sesión con refresh automático y cierre en el servidor
- [x] Espera progresiva tras intentos fallidos (además del límite de Supabase)
- [x] Roles `customer`, `support`, `admin`; panel solo para admin
- [ ] 2FA para administradores (pendiente, TOTP de Supabase)
- [ ] Importador de agencias para completar el directorio

Al añadir una pieza nueva, actualiza esta lista y, si cambia una regla, `BRAND.md` primero.

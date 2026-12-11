# Traevoo

Tienda online independiente para Venezuela. Catálogo curado, precio final en bolívares a tasa BCV y dos servicios de entrega propios: **Traevoo Express** y **Traevoo Smart**.

Sin frameworks, sin build, sin dependencias. HTML, CSS y JavaScript planos.

---

## Cómo verla

```bash
# opción 1 — servidor local (recomendado: la tasa se actualiza en vivo)
node serve.mjs
# → http://localhost:4173

# opción 2 — abrir directo
# doble clic en index.html
```

La opción 2 funciona completa, pero algunos navegadores bloquean la llamada a la API de la tasa cuando el origen es `file://`; en ese caso se usa la tasa de respaldo de `config.js`.

**Requisitos:** Node 18+ solo para el servidor. La web no necesita nada.

---

## Rutas

| Ruta | Pantalla |
|---|---|
| `#/` | Inicio editorial |
| `#/tienda` | Catálogo con filtros, búsqueda y orden |
| `#/novedades` | Recién llegado |
| `#/ofertas` | Piezas con precio de referencia |
| `#/categorias` | Las ocho categorías |
| `#/c/:id` | Selección temática (`escritorio`, `salir`, `regalo`) |
| `#/p/:slug` | Ficha de producto |
| `#/carrito` | Carrito |
| `#/checkout` | Datos, entrega y pago |
| `#/pedido/:ref` | Pedido con timeline |
| `#/pedidos` | Historial y búsqueda por número |
| `#/cuenta` | Cuenta, favoritos y datos |
| `#/solicitar` | Solicitar un producto |
| `#/ayuda` | Entregas, pagos, FAQ y contacto |
| `#/legal` | Términos, privacidad, devoluciones |
| `#/admin` | Panel interno (no enlazado en el menú) |

---

## Estructura

```
traevoo/
├─ index.html                 cabecera, footer, tabbar y contenedor
├─ serve.mjs                  servidor estático sin dependencias
├─ assets/
│  ├─ css/styles.css          sistema visual completo
│  ├─ js/config.js            ⚙️ marca, tasa, entregas, pagos, cupón
│  ├─ js/data.js              🛍️ catálogo + categorías + selecciones
│  ├─ js/fx.js                tasa euro ↔ bolívar
│  ├─ js/store.js             carrito, favoritos, cuenta, pedidos, solicitudes
│  ├─ js/ui.js                formato, iconos, modales, toasts
│  ├─ js/views.js             todas las pantallas
│  ├─ js/app.js               router + acciones + autenticación
│  └─ img/                    fotografía de ejemplo
├─ brand/                     logotipo, isotipo, iconos PWA y plantillas
├─ tools/test.mjs             prueba end-to-end (16 comprobaciones)
├─ AGENTS.md                  reglas para agentes que trabajen el repo
├─ BRAND.md                   manual de marca (logo, color, tipo, voz)
├─ CONCEPTO.md                modelo de negocio, números y plan
├─ PROVEEDORES.md             operación interna de abastecimiento
├─ manifest.webmanifest       iconos y datos de instalación PWA
└─ README.md
```

---

## Qué cambiar antes de publicar

### 1. Marca y contacto

`assets/js/config.js`:

```js
brand: 'Traevoo',
legalName: 'Traevoo C.A.',
email: 'hola@traevoo.com',
whatsapp: '584120000000',   // sin + ni espacios
instagram: 'traevoo',
```

El logotipo está en `index.html` (busca `logo__word` y `logo__mark`) y el favicon en el `<head>`.

### 2. Tasa

```js
fx: {
  source: 'oficial',   // 'oficial' (BCV) o 'paralelo'
  spread: 0.15,        // ajuste que cubre TU costo real de divisas
  fallbackEur: 1021.45
}
```

`spread` no es decorativo: hoy el paralelo está ~15,7 % arriba del BCV. Si cobras BCV y compras paralelo, pierdes ~14 % en cada venta. Calíbralo con lo que tú pagas por USDT o Zelle.

La tasa se muestra en cada ficha, se bloquea 20 minutos en el checkout (`rateLockMinutes`) y se cachea 6 horas. Fuente: `ve.dolarapi.com`.

### 3. Entregas

```js
delivery: {
  express: { label: 'Traevoo Express', days: '7–10 días', price: 24.9, note: '…', icon: 'bolt' },
  smart:   { label: 'Traevoo Smart',   days: '18–25 días', price: 11.9, note: '…', icon: 'box' },
  now:     { label: 'Traevoo Now',     days: '24–48 h',   price: 4.9,  disabled: true }
}
freeDeliveryFrom: 280
```

`now.disabled: true` lo muestra como «Próximamente». **No lo actives hasta tener inventario físico en Venezuela.**

### 4. Cobro

```js
pay: {
  pagomovil: { bank, phone, id, holder },
  binance:   { id, mail },
  zelle:     { mail, holder }
}
```

Aparecen en la página del pedido con botón para copiar. Cámbialos.

### 5. Catálogo

Dos caminos:

1. **Panel interno** (`#/admin`): nombre, marca, categoría, condición, disponibilidad, **costo**, **margen** y el precio se calcula solo. También proveedores, entregas y foto.
2. **A mano** en `assets/js/data.js`.

```js
{
  id: 'sony-wh1000xm4', slug: 'sony-wh1000xm4',
  brand: 'Sony', title: 'WH-1000XM4', sub: 'Audífonos con cancelación de ruido',
  cat: 'Audio', cond: 'Como nuevo — sin uso',
  availability: 'bajo-pedido',          // inmediata | limitada | bajo-pedido | agotado
  delivery: ['express', 'smart'],
  price: 148, compare: 299,             // precio de venta final
  cost: 118.4,                          // interno, nunca se publica
  img: 'assets/img/headphones.jpg',
  added: '2026-12-08', featured: true, tags: ['nuevo'],
  specs: ['Cancelación de ruido adaptativa', 'Batería de 30 h'],
  supplier: { name: 'Proveedor US-01', url: '', note: 'Lote verificado' }
}
```

**Regla de precio:** `price = cost × (1 + margen)`. Con 25 % de margen, un costo de €118,40 se vende en €148. Si cargas el costo como precio, trabajas gratis.

**Regla de disponibilidad:** `inmediata` solo con inventario físico en Venezuela. Todo lo demás es `bajo-pedido` o `limitada`.

---

## Panel interno

`#/admin` permite:

- Crear productos calculando el precio por margen.
- Ver el catálogo con su margen y estado.
- Registrar proveedores por producto.
- Leer las solicitudes de clientes.
- Exportar el catálogo a JSON o copiarlo para `data.js`.

**En producción esto no puede ser público.** Ver la sección de Supabase.

---

## Publicar (Cloudflare Pages)

El sitio es estático: no hay build de framework, solo un paso que copia lo público a `dist/`.

```bash
npm run build     # arma dist/ (~1,8 MB, 41 archivos)
npm run deploy    # build + wrangler pages deploy dist
```

- **Producción:** https://traevoo.pages.dev
- **Proyecto:** `traevoo` en Pages, cuenta `thepilotdev@gmail.com`
- **Caché y cabeceras:** `tools/_headers` → assets 7 días, iconos 1 año, HTML sin caché.
- **Dominio propio:** `npx wrangler pages domain add traevoo.com --project-name traevoo` (el DNS debe estar en Cloudflare).

Lo que **no** se publica: `supabase/`, `tools/`, `brand/src`, `brand/social`, `preview/`, markdown y `node_modules`.

---

## Backend (Supabase)

| Dato | Valor |
|---|---|
| Proyecto | `kvaltsoikkxmcgfrprfv` · región us-east-2 |
| API | `https://kvaltsoikkxmcgfrprfv.supabase.co` |
| Front | publishable key en `assets/js/config.js` (segura para el navegador) |
| Base de datos | pooler `aws-0-us-east-2.pooler.supabase.com:5432` (el host directo es IPv6) |

```bash
$env:SUPABASE_DB_PASSWORD="…"   # nunca al repositorio
node supabase/db.mjs schema     # tablas, RLS, RPC
node supabase/db.mjs seed       # 19 productos desde data.js
```

**Tablas:** `products`, `supplier_costs`, `orders`, `favorites`, `requests`, `newsletter`, `profiles`, `admins`.

**Políticas:** catálogo de lectura pública; costos y administración solo para `admins`; los pedidos se pueden crear sin cuenta y solo se leen los propios; seguimiento por número + correo con `rpc/track_order`; favoritos y perfil atados al usuario.

**Cliente:** `assets/js/supabase.js`, sin dependencias. Si falta configuración, la tienda sigue funcionando con el catálogo local de `data.js`.

### Pendiente en el panel de Supabase

1. **Auth → Email:** desactivar *Confirm email* para que el registro inicie sesión al instante (o configurar SMTP propio).
2. **Auth → Providers → Google:** activar con Client ID y Secret de Google Cloud; redirect `https://kvaltsoikkxmcgfrprfv.supabase.co/auth/v1/callback`.
3. **Admin:** promover tu usuario
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'tu@correo.com';
   ```
4. **Seguridad:** rotar la contraseña de la base (se compartió en el chat) y guardarla solo en el gestor de secretos.

---

## Cuentas y roles

### Flujo

| Paso | Cómo funciona |
|---|---|
| Registro | Correo + contraseña, nombre, cédula, teléfono, estado, ciudad y oficina de Zoom; términos obligatorios |
| Verificación | Supabase envía el correo; la app muestra «revisa tu correo» con opción de reenviar |
| Google | OAuth real; al volver se abre **Completar perfil** para pedir cédula, teléfono y agencia |
| Recuperación | Enlace por correo → la app abre el formulario de contraseña nueva |
| Sesión | Token con refresh automático; si vence, se refresca y se repite la petición |
| Cierre | `POST /auth/v1/logout` y limpieza local |

### Verificación de correo

Con `Confirm email` activo (estado actual), el registro no inicia sesión hasta que el usuario abre el enlace. Supabase usa su SMTP compartido, que tiene un límite de pocos correos por hora y suele caer en spam.

Dos caminos, ambos en Authentication:

1. **Producción (recomendado):** conectar SMTP propio (Resend, Postmark, SendGrid) y dejar la confirmación activada.
2. **Para probar hoy:** desactivar `Confirm email`. El registro inicia sesión al instante y la verificación se puede reactivar después.

La app traduce los errores de Supabase (`rate limit`, `invalid login`, `email not confirmed`, correo ya registrado) para que el usuario sepa qué pasó.

### Roles

`customer` se asigna al registrarse. `support` y `admin` se otorgan a mano:

```bash
node supabase/roles.mjs list
node supabase/roles.mjs set tu@correo.com admin
node supabase/roles.mjs set soporte@traevoo.com support
```

- `admin`: entra a `#/admin`, gestiona catálogo, costos y solicitudes.
- `support`: puede leer pedidos y solicitudes (las políticas ya lo contemplan; falta la pantalla).
- `customer`: solo lo suyo.

El panel `#/admin` responde «Acceso restringido» si el usuario no tiene rol `admin`.

### Subcategorías e imágenes

- Taxonomía en `ML.SUBS` (`assets/js/data.js`): cada categoría tiene sus subcategorías. El catálogo muestra chips de segundo nivel al elegir una categoría, y el panel permite asignarla por producto.
- Las imágenes locales se convierten a WebP en 640 px con `npm run images`, que genera `assets/img/manifest.js`; las tarjetas usan `srcset` y `sizes`. Las fotos remotas (eBay) se sirven tal cual con `loading="lazy"`.

### Agencias

Solo **Zoom**. `public.branches` guarda el directorio completo: 267 oficinas Zoom en 21 estados (54 en Caracas). El formulario filtra estado → ciudad → oficina y arranca en Distrito Capital. La fuente está en `supabase/data/zoom-todas.csv`.

Para actualizarlo, edita `supabase/data/zoom-todas.csv` (columnas `estado;ciudad;nombre;direccion`) y ejecuta:

```bash
node supabase/import-branches.mjs zoom.csv --replace
```

Acepta también `carrier,state,city,name,address,phone`. Sin `--replace` suma sin borrar.

Si una ciudad no tiene oficinas cargadas, el registro queda «Por confirmar al despachar» en vez de inventar una dirección.

### Seguridad

- Contraseñas gestionadas por Supabase (bcrypt); la app nunca las almacena.
- Límite de intentos de Supabase + espera progresiva en el cliente tras 3 fallos (30 s, 60 s, 90 s…).
- RLS en todas las tablas: el perfil y los favoritos solo los ve su dueño.
- La publishable key puede viajar al navegador; la `sb_secret_…` vive solo en `.env` y en funciones de servidor.
- 2FA para administradores queda pendiente (Supabase lo soporta con TOTP).

---

## Operación

### Entornos

| Entorno | URL | Build | Indexación |
|---|---|---|---|
| Producción | https://traevoo.pages.dev | `npm run build` | indexable |
| Staging | https://traevoo-staging.pages.dev | `npm run build:staging` | `noindex` + badge |
| Local | http://localhost:4173 | `npm run dev` | `noindex` |

`env.js` define el entorno en tiempo de ejecución. La fuente son `env/production.js`, `env/staging.js` y `env.js` (local). En Cloudflare hay dos proyectos Pages: `traevoo` y `traevoo-staging`.

**Bases de datos separadas:** producción usa `kvaltsoikkxmcgfrprfv` (us-east-2) y staging usa `hkeaninenwvaqiyjmzfo` (us-west-2), cada una con su esquema, sus 19 productos y sus políticas. Los usuarios y pedidos de una no existen en la otra.

### Backups

```bash
npm run backup                                   # backups/traevoo-AAAAMMDD-HHmm.json
node supabase/restore.mjs --file=… --schema=restore_test   # prueba sin tocar producción
node supabase/restore.mjs --file=…               # restaura en producción (transaccional)
```

- El backup incluye todas las tablas públicas, el manifiesto de conteos y una copia de `schema.sql` / `ops.sql`.
- Restaurar en un esquema temporal y comparar conteos es la prueba de restauración; si algo no cuadra, termina con código 1.
- Automático: tarea programada de Windows **"Traevoo Backup"** (diaria 05:00, este equipo) y `.github/workflows/backup.yml` como respaldo en la nube.
  - La tarea local es la que corre hoy: `schtasks /Query /TN "Traevoo Backup"`. Guarda en `backups/` y rota a 30 archivos.
  - GitHub Actions **no arranca jobs en esta cuenta** (hasta un `echo` da `startup_failure`), así que ese workflow queda listo pero inactivo hasta habilitar Actions/billing o hacer el repo público.
- Última prueba local: 19 productos y 19 costos restaurados, conteos idénticos.
- **Proveedores**: `npm run sync` actualiza precio y disponibilidad de los productos con link (tarea programada «Traevoo Sync», 06:00).

### Storage

- `products` — público, 5 MB por archivo, solo `jpeg/png/webp`. Lectura pública, escritura solo para administradores.
- `backups` — privado, sin políticas públicas.
- La subida desde el panel queda pendiente de conectar con una sesión de administrador real.

### Variables y secretos

- **Local:** `.env` (ignorado por git) con `SUPABASE_DB_PASSWORD`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Los scripts cargan el archivo solos.
- **GitHub:** los mismos nombres en *Settings → Secrets and variables → Actions*.
- **Front:** solo la publishable key, que es pública por diseño. Nunca `service_role` ni la contraseña de la base.
- **Pendiente:** rotar la contraseña de la base (se compartió en el chat).

### Cola y tareas programadas

- `public.jobs` + `enqueue_job()` + `claim_jobs()` (con `for update skip locked`) para trabajo asíncrono.
- `pg_cron`: `traevoo_cleanup` a las 04:00 UTC y `traevoo_jobs_retry` cada 10 minutos.

### Monitoreo

- `client_errors`: errores del navegador, máximo 5 por sesión, sin datos personales.
- `rpc/health()` (solo admin): productos activos, pedidos del día, pendientes, solicitudes, trabajos y errores de las últimas 24 h.
- Logs completos en los paneles de Cloudflare y Supabase.

### Despliegue y rollback

- CI: `.github/workflows/deploy.yml` — push a `main` despliega producción; un PR despliega staging.
- Manual: `npm run deploy` y `npm run deploy:staging`.
- Rollback: `node tools/rollback.mjs --list` y `node tools/rollback.mjs --to=<id>`. Requiere un token de Cloudflare con *Pages: Edit*.

---

## Probar

```bash
# 1. abre Edge/Chrome con depuración remota
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" \
  --headless=new --no-sandbox --remote-debugging-port=9222 \
  --user-data-dir=./.browser about:blank

# 2. en otra terminal
node tools/test.mjs
```

Cubre: inicio, ausencia de lenguaje de intermediación, carrito, stock limitado, cupón, validación del checkout, creación de pedido, persistencia, 8 estados, registro, buscador, solicitud, cálculo de margen en el panel, alta de producto y 404.

---

## Límites de esta versión

- **Backend conectado:** catálogo, cuentas, pedidos, favoritos, solicitudes y newsletter viven en Supabase. Si falla la red o falta configuración, la tienda sigue con el catálogo local y guarda en el navegador.
- **Sin cobro automático:** el pedido queda en «Pedido recibido» y se coordina por WhatsApp, como opera la mayoría del comercio venezolano.
- **Google:** el código ya redirige al OAuth real; falta activar el proveedor en Supabase (Auth → Providers).
- **Confirmación de correo:** si está activa, el registro no inicia sesión hasta confirmar. Desactívala o configura SMTP.
- **Panel interno:** todavía escribe en el navegador. Falta el rol `admins` y conectar el formulario a `products` y `supplier_costs`.
- **Fotos de stock:** no representan el artículo exacto. Usa fotos propias o del proveedor autorizadas.
- **Precios de ejemplo:** 19 piezas con margen del 20 % ya aplicado; ajústalo a tu realidad.

---

## Créditos

Diseño y código a medida. Tipografías: Fraunces, Inter Tight y JetBrains Mono (Google Fonts). Fotografía de ejemplo: Unsplash.

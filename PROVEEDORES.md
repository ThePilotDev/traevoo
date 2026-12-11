# Proveedores y abastecimiento (interno)

> **Este documento no se publica.** Describe cómo Traevoo consigue lo que vende.
> La tienda habla de productos, precios y entregas; el abastecimiento es infraestructura.

---

## 1. La regla de oro

El cliente compra **un producto de Traevoo**, no una gestión de compra. Por eso:

- El catálogo público nunca muestra el nombre del proveedor, el costo ni el enlace de origen.
- La ficha sí declara **condición**, **disponibilidad** y **plazo**. Eso es información del producto, no del proveedor.
- El panel `#/admin` es el único lugar donde conviven costo, margen y proveedor.

---

## 2. Modelo de costo y precio

```
precio_venta = costo_adquisicion × (1 + margen)
margen_objetivo = 20 % – 30 %
```

Ejemplo: costo €118,40 → precio €148 (20 %). El redondeo se hace a euros enteros o a `,90` para que el precio se vea comercial.

Componentes que deben entrar en el costo:

| Componente | Dónde vive |
|---|---|
| Precio del proveedor | `cost` |
| Flete internacional | costo logístico (sumar al costo o cobrarlo en la entrega) |
| Riesgo de cambio | `spread` de la tasa |
| Devoluciones estimadas | 2–3 % del costo |

Si el flete se cobra aparte (como hace la tienda con Express/Smart), el `cost` debe ser el costo del producto puesto en el país, sin el último kilómetro.

---

## 3. Canales de abastecimiento

### 3.1 Manual (mes 1)
Se compra a un proveedor concreto, se guarda el enlace y el comprobante en `supplier`. Suficiente para 20–40 piezas. El panel ya lo soporta:

```js
supplier: { name: 'Proveedor US-01', url: 'https://…', note: 'Lote verificado 08/12', links: [] }
```

### 3.2 API de proveedor (mes 2–3)
Cualquier proveedor con API autorizada se integra igual: se lee precio y disponibilidad, se recalcula el precio de venta con el margen y se actualiza el catálogo.

### 3.3 eBay Browse API (un canal más)
eBay es un proveedor posible, no la identidad de la tienda. Su API oficial permite leer precio, imagen, vendedor y disponibilidad sin scrapear.

**Credenciales** — [developer.ebay.com](https://developer.ebay.com) → Application Keys → producción. Guarda `App ID`, `Cert ID` y `Dev ID` **en el servidor**.

**Token** (`client_credentials`, dura ~2 h):

```js
const basic = Buffer.from(`${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`).toString('base64');
const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
  body: new URLSearchParams({
    grant_type: 'client_credentials',
    scope: 'https://api.ebay.com/oauth/api_scope'
  })
});
const { access_token } = await res.json();
```

**Consulta de un artículo:**

```js
// GET /buy/browse/v1/item/{itemId}
const r = await fetch(`https://api.ebay.com/buy/browse/v1/item/${itemId}`, {
  headers: { Authorization: `Bearer ${access_token}`, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US' }
});
if (r.status === 404) {
  // el listado terminó → availability = 'agotado' y conservar la ficha
} else {
  const item = await r.json();
  const stock = item.estimatedAvailabilities?.[0]?.estimatedAvailableQuantity ?? 0;
}
```

Límite por defecto: ~5.000 llamadas/día. Con 40 piezas y una pasada diaria sobra.

**Reglas del canal:** no scrapear, no usar su marca en la tienda, no presentar sus fotos como propias de forma permanente, y no afirmar ninguna alianza. Las compras que hace Traevoo para un cliente **no generan comisión de afiliado** (la comisión aplica a tráfico referido, no a compra propia).

---

## 4. Sincronización diaria

```js
for (const p of productos) {
  const item = await getItem(p.supplier_item_id);
  if (!item) { await db.update(p.id, { availability: 'agotado' }); continue; }

  const costo = Number(item.price.value) * FX_USD; // si viene en USD
  await db.update(p.id, {
    cost: costo,
    price_eur: Math.ceil((costo * 1.25) / 5) * 5,   // margen 25 %, redondeo a 5
    availability: stock > 1 ? 'limitada' : stock === 1 ? 'bajo-pedido' : 'agotado'
  });
}
```

**Nunca borres un producto agotado.** Márcalo y conserva la ficha: sirve para mostrar «agotado», ofrecer alternativa y no perder el historial de precios.

---

## 5. Mapa de estados

| Proveedor | Estado en Traevoo |
|---|---|
| Sin stock | `agotado` |
| 1 unidad | `limitada` o `bajo-pedido` |
| Pedido a fábrica con plazo | `bajo-pedido` |
| Inventario propio en Venezuela | `inmediata` |

`inmediata` **solo** con inventario físico. Todo lo demás se declara bajo pedido, aunque el proveedor tenga 500 unidades.

---

## 6. Evidencia y garantía

Por cada pedido, guarda:

- Enlace y comprobante de compra al proveedor.
- Fotos del paquete al recibirlo y al despacharlo.
- Número de seguimiento.
- Fecha de compra y plazo prometido.

Sirve para tres cosas: reclamar al proveedor, responder al cliente con pruebas y calcular tu costo real por categoría.

---

## 7. Qué no debe aparecer nunca en el front

- Nombre del proveedor y enlace de origen.
- Costo, margen o markup.
- Tarifas por peso, comisiones de gestión o calculadoras de importación.
- Instrucciones de casillero.
- Credenciales de API.

La tienda puede decir «producto importado» y «disponible bajo pedido». Eso es condición y disponibilidad, no abastecimiento.


## Integración eBay (estado)

- **Adaptador**: `functions/api/ebay/lookup.js` hace OAuth client_credentials y consulta el artículo. Cambia entre sandbox y producción con `EBAY_ENV`. El catálogo no depende de eBay: guarda `links[]` y `source` (provider, itemId, variationId, vendedor, cantidad, última revisión).
- **Importación**: panel → pegar URL → trae título, marca, fotos, precio, envío, tax y vendedor, y guarda los identificadores de publicación y variante.
- **Sincronización**: `npm run sync` (o la tarea programada **Traevoo Sync**, diaria 06:00) consulta precio y disponibilidad, recalcula costo con tax + envío, aplica margen, marca agotados, desactiva publicaciones eliminadas y productos no rentables. Reintentos con backoff y 1,1 s entre llamadas.
- **Reputación**: se guarda feedback y score del vendedor para decidir respaldos.
- **Verificación manual**: casilla «Verificado» por producto.
- **Límites**: Browse API ~5.000 llamadas/día por app; el sync respeta pausa y reintentos.
- **Licencias**: las fotos son del vendedor. Usar imágenes propias o con permiso, y no atribuir mal marca ni modelo.
- **Acceso de producción**: el keyset PRD ya funciona. Para autorización del modelo de negocio, eBay la revisa desde developer.ebay.com (Application Growth Check).

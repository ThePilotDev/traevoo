# TRAEVOO — concepto, modelo y plan

> Tienda independiente venezolana. Lo difícil de encontrar, más fácil de comprar.
> Documento de trabajo — diciembre 2026.

---

## 1. Qué es Traevoo

Una tienda online multimarca con identidad propia: selecciona productos internacionales por calidad, precio y disponibilidad, los vende con precio final en bolívares y los entrega en Venezuela con dos servicios propios, **Traevoo Express** y **Traevoo Smart**.

No es un courier. No es un casillero. No es un intermediario de compras. Es una marca de retail digital que resuelve la parte difícil —elegir, conseguir, traer, responder— sin poner esa mecánica en el centro de la experiencia.

**Lema:** *Lo difícil de encontrar, más fácil de comprar.*

---

## 2. El cambio de posicionamiento

La versión anterior se presentaba como un servicio de compras por encargo: pegabas un link, veías tarifas por peso, calculabas importación. Eso tiene tres problemas comerciales:

1. **Le enseña al cliente a hacerlo solo.** Si le explicas que el producto sale de un marketplace y que el envío cuesta X, ¿por qué te pagaría a ti?
2. **Compite por precio de flete**, que es el margen más delgado y el más difícil de defender.
3. **Te convierte en un proveedor reemplazable**, no en una marca.

Traevoo vende **producto**, no proceso. El abastecimiento internacional es infraestructura interna: aparece en el panel de operación y en los términos legales, nunca en el escaparate.

**Lo que se eliminó de la interfaz pública:** calculadora de importación, tarifas por libra/kilo, formulario para pegar enlaces, comisiones de intermediación, instrucciones de casillero, lenguaje de courier (aéreo, marítimo, encomienda), referencias promocionales a proveedores.

**Lo que se conservó por dentro:** costos de adquisición, márgenes, enlaces de proveedor, disponibilidad, sincronización y rentabilidad — todo en el panel `#/admin`.

---

## 3. Modelo comercial (tres capas)

### Capa 1 — Catálogo con criterio
20–40 piezas activas, no 2.000. Cada producto entra por una razón: calidad comprobada, precio que tiene sentido y disponibilidad real. Ocho categorías: Audio, Calzado, Relojes, Fotografía, Moda, Tecnología, Hogar, Coleccionables.

Cada ficha declara **condición real** y **disponibilidad real**: entrega inmediata (solo con inventario local), disponibilidad limitada, bajo pedido o agotado. Sin urgencias inventadas.

### Capa 2 — Precio final en bolívares
El cliente ve euros y bolívares al mismo tiempo, con la tasa BCV del día y su fecha. La tasa se bloquea 20 minutos al entrar al checkout.

```
Precio de venta = costo de adquisición × (1 + margen)
                ≈ costo × 1,25   →   20 % de margen bruto
```

El margen no puede salir del envío: el envío se cobra a precio de costo o con un margen mínimo.

### Capa 3 — Entrega como producto
Dos servicios con nombre, icono, plazo y precio propios:

| Servicio | Plazo | Precio | Promesa |
|---|---|---|---|
| **Traevoo Express** | 7–10 días | €24,90 (gratis desde €280) | Recibe tu compra en menos tiempo |
| **Traevoo Smart** | 18–25 días | €11,90 | Ahorra eligiendo una entrega más pausada |
| **Traevoo Now** | 24–48 h | — | Próximamente, cuando exista inventario en Venezuela |

`Now` está visible pero deshabilitado a propósito: comunica que la marca va a tener inventario local sin prometer lo que todavía no puede cumplir.

---

## 4. Los números

### 4.1 La tasa: el error que mata tiendas

Hoy (10 dic 2026): BCV **1.021,45 Bs/€**, paralelo **1.182,32 Bs/€**. Brecha: **15,7 %**.

Si cobras a BCV y compras divisas al paralelo, de cada 100 Bs recuperas 86. **Pierdes 14 % antes de empezar.** Por eso Traevoo calcula con **BCV + 15 % de ajuste**, lo declara en cada ficha y lo explica en la página de ayuda. Si tu costo real de divisas baja, bajas el ajuste; si sube, lo subes. Pero nunca cobras BCV "porque es la oficial" mientras pagas paralelo.

### 4.2 Un pedido real

Sony WH-1000XM4:

| Concepto | € |
|---|---|
| Costo de adquisición | 118,40 |
| **Precio de venta** | **148,00** |
| Margen bruto del producto | 29,60 (20 %) |
| Entrega Express cobrada | 24,90 |
| Costo real de la entrega | ~22,00 |
| **Margen total del pedido** | **32,50 (18,8 % sobre €172,90)** |

### 4.3 Punto de equilibrio

Costos fijos estimados: dominio y correo (€15/mes), herramientas (€30), contable (€60), imprevistos (€80) ≈ **€185/mes**.
Con €32 de margen por pedido, el equilibrio está en **6 pedidos al mes**. Un sueldo de €900 requiere **~34 pedidos**.

### 4.4 Dónde se rompe
- **Ticket menor a €60:** margen de €8–12. Una devolución se come cinco ventas.
- **Piezas pesadas o frágiles:** el flete se come el margen.
- **Electrónica con batería:** restricciones de transporte. Confirma con tu operador antes de listar.

---

## 5. Riesgos y cómo se tapan

| Riesgo | Qué pasa | Respuesta Traevoo |
|---|---|---|
| **Agotado** | El proveedor ya no tiene la pieza | Se confirma disponibilidad antes de procesar el pago; reembolso o alternativa el mismo día |
| **Tasa** | El bolívar se mueve entre cobro y compra | Tasa bloqueada 20 min + ajuste declarado + compra de divisas el mismo día |
| **Aduana** | Recargo que el cliente no esperaba | Se avisa antes de pagar; los términos aclaran qué no está incluido |
| **Fraude** | Comprobante falso de Pago Móvil | Verificación bancaria antes de comprar; el pedido queda "recibido" hasta confirmar |
| **Daño o pérdida** | Llega golpeado o no llega | Revisión y fotos antes de enviar; reclamo al proveedor y al transporte |
| **Sobreventa** | Prometer stock que no existe | Solo "entrega inmediata" con inventario físico en Venezuela |

---

## 6. Legal en una página

> No es asesoría legal. Antes de operar, un abogado venezolano debe revisar los términos.

- **Traevoo vende.** Frente al cliente es el vendedor, no un mandatario. Los términos lo dicen y eso simplifica reclamos.
- **Procedencia:** se declara que parte del catálogo se adquiere a proveedores internacionales una vez confirmado el pedido. No se oculta la condición ni el plazo.
- **Precio:** total visible antes del pago, con tasa, fecha y servicios de entrega desglosados.
- **Aduana:** el cliente es el importador; aranceles e IVA no están incluidos salvo que se indique lo contrario.
- **Datos:** solo nombre, correo, teléfono y dirección. Política de privacidad publicada. Nada de cédula si no se necesita.
- **Garantía:** 30 días Traevoo por defectos + garantía del fabricante cuando aplique. Devoluciones con fotos dentro de 48 h tras la entrega.

---

## 7. El nombre

**Traevoo** — de *trae*, con una terminación redonda y fácil de recordar. Se pronuncia "tra-e-vú", se escribe sin pensar y funciona en WhatsApp, en un dominio y en una etiqueta de envío.

Cómo apropiarse de él:
1. Registrar **traevoo.com** y las variantes (.shop, .store).
2. Registrar la marca en **SAPI** (clases 35 y 39).
3. Asegurar `@traevoo` en Instagram y TikTok.
4. Usar siempre la misma grafía: **traevoo** en el logotipo, **Traevoo** en el texto.

Alternativas que se evaluaron y por qué se descartaron: *Maleta* (bonita, pero suena a viaje), *Vitrina* (genérica), *Cometa* (juguetería), *Traelo* (informal para ticket alto), *Encomienda* (carga histórica colonial).

---

## 8. Identidad visual

**Editorial, no plantilla.** Marfil cálido, carbón y un azul suave (`#5B79E6`) que aparece en acentos, nunca en bloques gritones.

- **Tipografía:** Fraunces (serif variable, titulares en peso 300 con itálicas) + Inter Tight (navegación, precios, controles). El mono queda para números de pedido y tasa.
- **Composición:** rejilla asimétrica, secciones numeradas (01, 02, 03), reglas de 1 px, mucho aire, fotografía grande.
- **Esquinas:** 2–4 px. Nada de píldoras gigantes ni glassmorphism.
- **Movimiento:** solo hover de imagen y transiciones de 200–300 ms.
- **Lo que no hay:** sellos, códigos de barras, maletas, aviones, rayas de correo aéreo, carruseles infinitos.

---

## 9. Qué está construido en esta versión

- **Inicio editorial:** hero asimétrico, franja de marcas, recién llegado, bloque de selección, ofertas, categorías, tres selecciones temáticas, ventajas, FAQ y newsletter.
- **Tienda, Novedades y Ofertas** con filtros por categoría, búsqueda, orden y disponibilidad visible.
- **Nueve rutas** incluyendo `Categorías`, `Solicitar un producto`, `Mis pedidos` y `Panel interno`.
- **Ficha de producto** con galería, condición, tasa BCV con fecha, equivalencia en Bs, servicios de entrega, garantía, devoluciones y relacionados.
- **Carrito y checkout** con Express/Smart/Now, tasa bloqueada, cupón y pago por Pago Móvil, Binance o Zelle.
- **Pedido** con timeline de 8 estados reales e instrucciones de pago copiables.
- **Cuenta** con registro, Google (demo), favoritos e historial.
- **Solicitar un producto** como formulario discreto de detección de demanda.
- **Panel interno** con costo, margen, precio calculado, entregas, proveedores, solicitudes y exportación.

---

## 10. Roadmap

| Plazo | Objetivo |
|---|---|
| **Semana 1** | Dominio, correo, WhatsApp Business, 15 piezas reales con fotos propias, datos de cobro |
| **Semana 2–4** | 10 pedidos manuales. Medir margen real por categoría y ajustar el multiplicador |
| **Mes 2** | Supabase (auth + pedidos + catálogo), correos transaccionales, panel con roles |
| **Mes 3** | Sincronización con proveedores, alertas de agotado, métricas de conversión |
| **Mes 6** | Inventario local para Traevoo Now en las 3 categorías de mayor rotación |

**Regla:** automatiza lo que ya duele, no lo que todavía no existe.

---

## 11. La decisión

Traevoo no compite por tener el catálogo más grande, sino por **quitarle el trabajo al cliente**: elegir, verificar, traer y responder. Eso se sostiene si el margen alcanza para pagar atención humana y si la marca se ve como una tienda en la que se puede confiar.

La página ya está. El negocio empieza cuando el primer cliente reciba su caja y la abra.

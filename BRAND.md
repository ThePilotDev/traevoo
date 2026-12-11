# Traevoo — manual de marca

> Versión 1.0 · diciembre 2026
> Este documento manda. Si algo en la web, en una plantilla o en un texto no coincide con esto, se corrige.

---

## 1. La marca

**Traevoo** es una tienda independiente venezolana. Selecciona productos internacionales por calidad, precio y disponibilidad, y los entrega con dos servicios propios: **Traevoo Express** y **Traevoo Smart**.

- **Lema (exacto, no se traduce ni se altera):** *Lo difícil de encontrar, más fácil de comprar.*
- **Qué es:** una tienda de retail digital con criterio.
- **Qué no es:** un courier, un casillero, un intermediario de compras ni una réplica de un marketplace.

---

## 2. El isotipo: la T de brazo azul

La marca es una **T** construida con dos piezas: una barra horizontal con remates redondeados y un tallo que baja con la base redondeada. El extremo derecho de la barra es **azul**: es la punta que señala lo que vale la pena traer.

- **Rejilla:** 32 × 32. La T ocupa 20 × 16,2 unidades, centrada ópticamente.
- **Geometría:** barra de 6 unidades de alto y 20 de ancho; tallo de 5,6 de ancho, base semicircular de 2,8.
- **Color:** tinta `#15171A` + azul Traevoo `#5B79E6`. En fondos oscuros: marfil `#F7F4EE` + azul claro `#A8BCF5`.
- **Por qué:** letra inicial, legible a 16 px, sin parecido con la chispa de cuatro puntas que se usaba antes (demasiado cerca de Gemini). La punta azul es el detalle propio.

### Versiones

| Archivo | Uso |
|---|---|
| `logo-horizontal.svg` | Principal, fondos claros |
| `logo-horizontal-inverse.svg` | Principal, fondos oscuros |
| `logo-horizontal-mono.svg` | Una tinta (facturas, sellos, serigrafía) |
| `logo-stacked.svg` | Espacios cuadrados, packaging |
| `logo-stacked-inverse.svg` | Ídem sobre oscuro |
| `wordmark.svg` | Solo el nombre, cuando la marca ya está clara |
| `isotype.svg` | Favicon, avatar, app icon |
| `isotype-inverse.svg` | Sobre fondo oscuro |
| `isotype-mono.svg` | Una tinta |

### Normas de uso

- **Área de respeto:** el alto de la T a cada lado. Nada de texto ni gráficos dentro.
- **Tamaño mínimo:** 120 px de ancho en horizontal, 24 px para el isotipo.
- **No:** rotar, deformar, cambiar el azul por otro color, poner sombras, contornos, degradados, ni usar la T sin su punta azul.
- **No:** reconstruir el logo escribiendo "traevoo" con otra tipografía. Siempre los archivos de `brand/`.

---

## 3. Color

| Token | Hex | Uso |
|---|---|---|
| Marfil | `#F7F4EE` | Fondo principal |
| Carbón | `#15171A` | Texto, botón primario, footer |
| Azul Traevoo | `#5B79E6` | Acento: enlaces, numeración, detalles |
| Azul claro | `#A8BCF5` | Acento sobre fondos oscuros |
| Cielo | `#DDE6F7` | Bloques editoriales, newsletter |
| Arena | `#EFEAE1` | Superficies secundarias |
| Blanco | `#FFFFFF` | Tarjetas y formularios |
| Verde | `#2F7D5B` | Confirmaciones, descuentos |
| Ámbar | `#A9713A` | Disponibilidad limitada |

**Proporción:** 70 % marfil, 20 % carbón, 10 % azul. El azul nunca llena una sección completa.

---

## 4. Tipografía

| Uso | Fuente | Peso | Detalle |
|---|---|---|---|
| Titulares | **Fraunces** | 300 | Itálica para el énfasis, tracking −0,03 em |
| Interfaz | **Inter Tight** | 300–600 | Navegación, precios, formularios |
| Datos | **JetBrains Mono** | 400–500 | Número de pedido, tasa, códigos |

- **Titular de portada:** `clamp(46px, 6vw, 84px)`.
- **Título de sección:** `clamp(29px, 3,4vw, 44px)`.
- **Cuerpo:** 13–16 px, línea 1,55.
- **Micro-etiquetas:** 10 px, mayúsculas, tracking 0,16 em.
- **Nunca** más de dos pesos por pantalla. Nunca titular en mayúsculas.

---

## 5. Voz y tono

Habla como una persona que sabe de productos y no tiene tiempo para vender humo.

- **Sí:** frases cortas, datos concretos, condición real, plazos reales, primera persona del plural.
- **No:** "¡Increíble!", "no te lo pierdas", "últimas unidades", "el mejor del mercado", signos de exclamación.
- **Nunca** estas palabras en la interfaz pública: *courier, casillero, aéreo, marítimo, encomienda, intermediario, importación, tarifa por kilo, eBay*.
- **Sí** se puede decir: *importado, bajo pedido, disponibilidad limitada, entrega Express o Smart*.

Ejemplos:

> **Bien:** "Disponible bajo pedido. Confirmamos existencias antes de procesar el pago."
> **Mal:** "¡Últimas 3 unidades! Compra ya antes de que se agoten."

> **Bien:** "Seleccionado por Traevoo. Se trae especialmente para ti."
> **Mal:** "Lo compramos en eBay por ti y te lo reenviamos."

---

## 6. Sistema de diseño

- **Rejilla:** contenedor 1300 px, 32 px de margen (18 px en móvil), 4 columnas de producto.
- **Radios:** 2 px en imágenes y tarjetas, 3 px en botones y campos. Nada de píldoras salvo los chips de filtro.
- **Bordes:** 1 px `rgba(21,23,26,.14)`. Sin sombras salvo en modales.
- **Botones:** primario carbón → azul profundo al pasar; secundario borde fino.
- **Secciones:** numeradas (`01`, `02`…) con regla superior y titular serif.
- **Hover:** solo imagen (zoom 1,03) y subrayados. Sin rebotes ni desplazamientos bruscos.
- **Estados:** siempre con punto de color + texto. Nunca solo color.

### Responsive

| Corte | Cambio |
|---|---|
| 1180 px | 3 columnas de producto |
| 980 px | Una columna en hero, ficha y checkout; el resumen deja de ser sticky |
| 860 px | Aparece la barra inferior; se oculta el menú de escritorio |
| 720 px | 2 columnas, tipografía reducida, filtros en scroll horizontal |
| 400 px | Ajustes finos de titular y tarjetas |

Sin scroll horizontal en ningún ancho. Probar 320, 390, 768, 1024 y 1440.

---

## 7. Plantillas para redes

Todas se generan desde `brand/render.html` (abrir en el navegador y capturar al tamaño exacto) o se editan como HTML.

| Archivo | Medida | Uso |
|---|---|---|
| `social/post-1080x1080.png` | 1080×1080 | Post de producto |
| `social/oferta-1080x1350.png` | 1080×1350 | Oferta / feed vertical |
| `social/story-1080x1920.png` | 1080×1920 | Historia con lema |
| `social/og-1200x630.png` | 1200×630 | Open Graph / compartir enlace |

**Reglas:** el logo siempre arriba a la izquierda; el precio en serif; una sola idea por pieza; el lema solo en la pieza de marca, no en todas.

---

## 8. Checklist de identidad

- [x] Logotipo principal y versiones alternativas
- [x] Isotipo, favicon e iconos para PWA (192, 512, maskable, apple-touch)
- [x] Paleta de colores y sistema tipográfico
- [x] Sistema de diseño y componentes reutilizables
- [x] Identidad editorial premium y personalidad comercial
- [x] Diseño responsive para móviles, tablets y escritorio
- [x] Plantillas gráficas para redes sociales
- [x] Eliminar la identidad visual y terminología de courier

---

## 9. Archivos

```
brand/
├─ logo-horizontal.svg          · logo principal
├─ logo-horizontal-inverse.svg  · sobre oscuro
├─ logo-horizontal-mono.svg     · una tinta
├─ logo-stacked.svg             · vertical
├─ logo-stacked-inverse.svg
├─ wordmark.svg                 · solo el nombre
├─ isotype.svg                  · la T
├─ isotype-inverse.svg
├─ isotype-mono.svg
├─ brand-sheet.png              · hoja de marca
├─ icons/                       · favicon, PWA, app icon
├─ social/                      · plantillas 1080, 1350, 1920, OG
├─ render.html                  · generador de PNG
└─ src/                         · scripts de construcción y fuente Fraunces
```

El logotipo y el wordmark están **convertidos a curvas**: no dependen de que la fuente esté instalada.

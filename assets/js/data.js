/* =========================================================
   TRAEVOO — catálogo
   `cost` y `supplier` son datos internos de abastecimiento:
   no se muestran en la tienda, solo en el panel admin.
   ========================================================= */
window.ML = window.ML || {};

ML.SUBS = {
  Audio: ['Audífonos', 'Parlantes', 'Tornamesas'],
  Calzado: ['Sneakers', 'Deportivos', 'Botas'],
  Relojes: ['Smartwatch', 'Clásicos', 'Deportivos'],
  Fotografía: ['Cámaras', 'Instantáneas', 'Lentes'],
  Moda: ['Bolsos', 'Gafas', 'Denim'],
  Tecnología: ['Consolas', 'Periféricos', 'Drones'],
  Hogar: ['Cocina', 'Limpieza', 'Cuidado personal'],
  Coleccionables: ['Bloques', 'Figuras', 'Vintage']
};

ML.CATS = ['Audio', 'Calzado', 'Relojes', 'Fotografía', 'Moda', 'Tecnología', 'Hogar', 'Coleccionables'];

/* imagen y gancho de cada categoría para la landing */
ML.CAT_META = {
  'Audio':          { img: 'assets/img/headphones.jpg', blurb: 'Audífonos, parlantes y sonido portátil.' },
  'Calzado':        { img: 'assets/img/sneaker2.jpg',   blurb: 'Sneakers y clásicos que no se quedan.' },
  'Relojes':        { img: 'assets/img/watch.jpg',      blurb: 'Piezas para medir el tiempo con criterio.' },
  'Fotografía':     { img: 'assets/img/camera.jpg',     blurb: 'Cámaras, lentes y todo lo instantáneo.' },
  'Moda':           { img: 'assets/img/backpack.jpg',   blurb: 'Bolsos, gafas y básicos con historia.' },
  'Tecnología':     { img: 'assets/img/console.jpg',    blurb: 'Setup, gaming y gadgets que valen.' },
  'Hogar':          { img: 'assets/img/salon.jpg',      blurb: 'Objetos que mejoran el día a día.' },
  'Coleccionables': { img: 'assets/img/lego.jpg',       blurb: 'Para armar, guardar y presumir.' }
};

ML.COLLECTIONS = [
  { id: 'escritorio', title: 'El escritorio', blurb: 'Todo lo que hace que trabajar en casa se sienta bien.', ids: ['apple-magic-keyboard', 'sony-wh1000xm4', 'jbl-charge-5'] },
  { id: 'salir', title: 'Para salir', blurb: 'Tres piezas que combinan con todo y no pasan de moda.', ids: ['nike-air-max-90', 'rayban-round', 'fjallraven-kanken'] },
  { id: 'regalo', title: 'Regalo que sí', blurb: 'Cosas que se usan, se recuerdan y no se devuelven.', ids: ['polaroid-now-plus', 'lego-classic-11717', 'apple-watch-se'] }
];

ML.PRODUCTS = [
  {
    id: 'sony-wh1000xm4',
    subcat: 'Audífonos', slug: 'sony-wh1000xm4', brand: 'Sony',
    title: 'WH-1000XM4', sub: 'Audífonos con cancelación de ruido',
    cat: 'Audio', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['express', 'smart'],
    price: 148, compare: 299, cost: 118.4, img: 'assets/img/headphones.jpg',
    added: '2026-12-08', featured: true, tags: ['nuevo'],
    specs: ['Cancelación de ruido adaptativa', 'Batería de 30 h con carga rápida', 'Bluetooth 5.0 multipunto', 'Incluye estuche rígido y cables'],
    supplier: { name: 'Proveedor US-01', url: '', note: 'Lote verificado 08/12' }
  },
  {
    id: 'airpods-pro-2',
    subcat: 'Audífonos', slug: 'airpods-pro-2', brand: 'Apple',
    title: 'AirPods Pro 2.ª gen', sub: 'USB-C, con estuche de carga',
    cat: 'Audio', cond: 'Nuevo — caja abierta', availability: 'limitada',
    delivery: ['express'],
    price: 159, compare: 249, cost: 127.2, img: 'assets/img/earbuds.jpg',
    added: '2026-12-09', featured: true, tags: ['nuevo'],
    specs: ['Cancelación activa de ruido', 'Audio espacial personalizado', 'Estuche MagSafe USB-C', 'Garantía Apple vigente'],
    supplier: { name: 'Proveedor US-02', url: '', note: '2 unidades' }
  },
  {
    id: 'jbl-charge-5',
    subcat: 'Parlantes', slug: 'jbl-charge-5', brand: 'JBL',
    title: 'Charge 5', sub: 'Parlante portátil de 40 W',
    cat: 'Audio', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['smart'],
    price: 84, compare: 159, cost: 67.2, img: 'assets/img/speaker.jpg',
    added: '2026-12-06', tags: ['oferta'],
    specs: ['20 h de autonomía', 'Resistente al agua IP67', 'Powerbank integrado', 'Incluye correa'],
    supplier: { name: 'Proveedor ES-01', url: '' }
  },
  {
    id: 'nike-air-max-90',
    subcat: 'Sneakers', slug: 'nike-air-max-90', brand: 'Nike',
    title: 'Air Max 90', sub: 'Talla 9.5 US · blanco / rojo',
    cat: 'Calzado', cond: 'Nuevo — sin caja original', availability: 'bajo-pedido',
    delivery: ['express', 'smart'],
    price: 92, compare: 150, cost: 73.6, img: 'assets/img/sneaker2.jpg',
    added: '2026-12-09', featured: true, tags: ['nuevo'],
    specs: ['Talla 9.5 US / 42.5 EU', 'Nunca usados', 'Sin caja original', 'Envío con doble embalaje'],
    supplier: { name: 'Proveedor US-03', url: '' }
  },
  {
    id: 'nike-pegasus-39',
    subcat: 'Deportivos', slug: 'nike-pegasus-39', brand: 'Nike',
    title: 'Zoom Pegasus 39', sub: 'Talla 10 US · rojo',
    cat: 'Calzado', cond: 'Usado — excelente estado', availability: 'limitada',
    delivery: ['smart'],
    price: 78, compare: 130, cost: 62.4, img: 'assets/img/sneakers.jpg',
    added: '2026-12-04', tags: ['oferta'],
    specs: ['Talla 10 US / 44 EU', 'Suela al 90 %', 'Sin caja original', 'Limpios y desinfectados'],
    supplier: { name: 'Proveedor UK-01', url: '' }
  },
  {
    id: 'apple-watch-se',
    subcat: 'Smartwatch', slug: 'apple-watch-se', brand: 'Apple',
    title: 'Watch SE 44 mm', sub: 'GPS · correa blanca',
    cat: 'Relojes', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['express'],
    price: 169, compare: 279, cost: 135.2, img: 'assets/img/watch.jpg',
    added: '2026-12-07', featured: true, tags: ['nuevo'],
    specs: ['44 mm, GPS', 'Batería al 96 %', 'watchOS actualizado', 'Incluye cargador original'],
    supplier: { name: 'Proveedor US-04', url: '' }
  },
  {
    id: 'cronografo-suizo',
    subcat: 'Clásicos', slug: 'cronografo-suizo', brand: 'Vintage',
    title: 'Cronógrafo suizo', sub: 'Acero, correa de cuero',
    cat: 'Relojes', cond: 'Usado — excelente estado', availability: 'bajo-pedido',
    delivery: ['express', 'smart'],
    price: 235, compare: 450, cost: 188, img: 'assets/img/watch2.jpg',
    added: '2026-12-03',
    specs: ['Movimiento cronógrafo suizo', 'Caja de acero de 42 mm', 'Correa de cuero original', 'Revisado y calibrado'],
    supplier: { name: 'Proveedor CH-01', url: '' }
  },
  {
    id: 'sony-a6400',
    subcat: 'Cámaras', slug: 'sony-a6400', brand: 'Sony',
    title: 'Alpha a6400', sub: 'Cuerpo + lente 16-50 mm',
    cat: 'Fotografía', cond: 'Usado — excelente estado', availability: 'limitada',
    delivery: ['express'],
    price: 589, compare: 999, cost: 471.2, img: 'assets/img/camera.jpg',
    added: '2026-12-08', featured: true,
    specs: ['Sensor APS-C de 24.2 MP', 'Video 4K 30p', 'Lente 16-50 mm OSS', '≈ 8.400 disparos'],
    supplier: { name: 'Proveedor JP-01', url: '' }
  },
  {
    id: 'polaroid-now-plus',
    subcat: 'Instantáneas', slug: 'polaroid-now-plus', brand: 'Polaroid',
    title: 'Now+', sub: 'Cámara instantánea',
    cat: 'Fotografía', cond: 'Nuevo — sellado', availability: 'bajo-pedido',
    delivery: ['smart'],
    price: 89, compare: 149, cost: 71.2, img: 'assets/img/instant.jpg',
    added: '2026-12-05', tags: ['oferta'],
    specs: ['Control por app', 'Tripié y filtros incluidos', 'Compatible i-Type y 600', 'Sellada de fábrica'],
    supplier: { name: 'Proveedor DE-01', url: '' }
  },
  {
    id: 'rayban-round',
    subcat: 'Gafas', slug: 'rayban-round', brand: 'Ray-Ban',
    title: 'Round Metal', sub: 'Oro · lente G-15',
    cat: 'Moda', cond: 'Nuevo — con estuche', availability: 'bajo-pedido',
    delivery: ['express', 'smart'],
    price: 76, compare: 170, cost: 60.8, img: 'assets/img/sunglasses.jpg',
    added: '2026-12-02', tags: ['oferta'],
    specs: ['Montura metálica dorada', 'Lente G-15 de 50 mm', 'Estuche y paño originales', 'Modelo RB3447'],
    supplier: { name: 'Proveedor IT-01', url: '' }
  },
  {
    id: 'levis-501',
    subcat: 'Denim', slug: 'levis-501', brand: "Levi's",
    title: '501 vintage', sub: 'W32 L32 · azul medio',
    cat: 'Moda', cond: 'Usado — buen estado', availability: 'limitada',
    delivery: ['smart'],
    price: 48, compare: 98, cost: 38.4, img: 'assets/img/jeans.jpg',
    added: '2026-12-01',
    specs: ['Corte recto original', 'Denim 100 % algodón', 'Desgaste natural', 'Medidas verificadas'],
    supplier: { name: 'Proveedor US-05', url: '' }
  },
  {
    id: 'fjallraven-kanken',
    subcat: 'Bolsos', slug: 'fjallraven-kanken', brand: 'Fjällräven',
    title: 'Kånken 16 L', sub: 'Azul marino',
    cat: 'Moda', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['express', 'smart'],
    price: 68, compare: 110, cost: 54.4, img: 'assets/img/backpack.jpg',
    added: '2026-12-09', featured: true, tags: ['nuevo'],
    specs: ['Vinilón resistente al agua', 'Compartimento para laptop 13"', 'Incluye cojín de asiento', 'Etiqueta original'],
    supplier: { name: 'Proveedor SE-01', url: '' }
  },
  {
    id: 'nintendo-switch-oled',
    subcat: 'Consolas', slug: 'nintendo-switch-oled', brand: 'Nintendo',
    title: 'Switch OLED', sub: 'Blanco · 64 GB',
    cat: 'Tecnología', cond: 'Como nuevo — sin uso', availability: 'limitada',
    delivery: ['express'],
    price: 229, compare: 349, cost: 183.2, img: 'assets/img/console.jpg',
    added: '2026-12-08', featured: true,
    specs: ['Pantalla OLED de 7"', 'Dock y cables originales', 'Sin juegos', 'Joy-Con sin drift'],
    supplier: { name: 'Proveedor US-06', url: '' }
  },
  {
    id: 'dualsense-ps5',
    subcat: 'Periféricos', slug: 'dualsense-ps5', brand: 'Sony',
    title: 'DualSense', sub: 'Blanco · mando original',
    cat: 'Tecnología', cond: 'Nuevo — sellado', availability: 'bajo-pedido',
    delivery: ['smart'],
    price: 52, compare: 74, cost: 41.6, img: 'assets/img/controller.jpg',
    added: '2026-12-05', tags: ['oferta'],
    specs: ['Gatillos adaptativos', 'Retroalimentación háptica', 'Sellado de fábrica', 'Compatible con PC y PS5'],
    supplier: { name: 'Proveedor US-07', url: '' }
  },
  {
    id: 'dji-mini-3',
    subcat: 'Drones', slug: 'dji-mini-3', brand: 'DJI',
    title: 'Mini 3', sub: 'Dron con cámara 4K HDR',
    cat: 'Tecnología', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['express'],
    price: 359, compare: 499, cost: 287.2, img: 'assets/img/drone.jpg',
    added: '2026-12-07', featured: true,
    specs: ['Menos de 249 g', 'Cámara 4K HDR', '38 min de vuelo', 'Incluye control RC-N1'],
    supplier: { name: 'Proveedor US-08', url: '' }
  },
  {
    id: 'apple-magic-keyboard',
    subcat: 'Periféricos', slug: 'apple-magic-keyboard', brand: 'Apple',
    title: 'Magic Keyboard', sub: 'Blanco · con teclado numérico',
    cat: 'Tecnología', cond: 'Como nuevo — sin uso', availability: 'bajo-pedido',
    delivery: ['smart'],
    price: 72, compare: 109, cost: 57.6, img: 'assets/img/keyboard.jpg',
    added: '2026-11-29',
    specs: ['Layout US', 'Bluetooth y batería recargable', 'Teclado numérico', 'Cable Lightning incluido'],
    supplier: { name: 'Proveedor US-09', url: '' }
  },
  {
    id: 'dyson-supersonic',
    subcat: 'Cuidado personal', slug: 'dyson-supersonic', brand: 'Dyson',
    title: 'Supersonic', sub: 'Secador con accesorios',
    cat: 'Hogar', cond: 'Reacondicionado oficial', availability: 'bajo-pedido',
    delivery: ['express'],
    price: 249, compare: 429, cost: 199.2, img: 'assets/img/salon.jpg',
    added: '2026-12-06',
    specs: ['Reacondicionado por Dyson', 'Tres accesorios magnéticos', 'Motor digital V9', 'Garantía de 12 meses'],
    supplier: { name: 'Proveedor UK-02', url: '' }
  },
  {
    id: 'lego-classic-11717',
    subcat: 'Bloques', slug: 'lego-classic-11717', brand: 'LEGO',
    title: 'Classic 11717', sub: '1.500 piezas · caja sellada',
    cat: 'Coleccionables', cond: 'Nuevo — sellado', availability: 'bajo-pedido',
    delivery: ['smart'],
    price: 39, compare: 59, cost: 31.2, img: 'assets/img/lego.jpg',
    added: '2026-11-27', tags: ['oferta'],
    specs: ['1.500 piezas', 'Caja sellada de fábrica', 'Edad 4+', 'Ideal para regalo'],
    supplier: { name: 'Proveedor DE-02', url: '' }
  },
  {
    id: 'vinilos-jazz',
    subcat: 'Vintage', slug: 'vinilos-jazz', brand: 'Varios',
    title: 'Lote de vinilos jazz', sub: '10 LP · años 60–70',
    cat: 'Coleccionables', cond: 'Usado — buen estado', availability: 'limitada',
    delivery: ['smart'],
    price: 45, compare: 120, cost: 36, img: 'assets/img/turntable.jpg',
    added: '2026-11-25',
    specs: ['10 discos de artistas variados', 'Estado VG+ a NM', 'Fundas internas nuevas', 'Lista exacta por WhatsApp'],
    supplier: { name: 'Proveedor US-10', url: '' }
  }
];

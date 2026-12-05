/* Datos de la página: precios, productos, combos y reseñas en un solo lugar */
const DA = {
  wa: '573006096947',
  instagram: 'https://www.instagram.com/dulce.antojazo/',
  tiktok: 'https://www.tiktok.com/@dulceantojazo',
  img: '',

  sabores: ['Maracuyá', 'Limón', 'Fresa', 'Oreo', 'Arequipe'],

  eventos: [
    { id: 'postre1', cat: 'dulce', nombre: 'Mini postre 1 oz', img: 'postre1onz.webp',
      desc: 'Base de galleta crocante, relleno cremoso y capa de mermelada o galleta.',
      precio: 2400, mayor: 1900, desde: 30, nota: 'Desde 30 und: $1.900', sabores: true, minSabor: 10, min: 10 },
    { id: 'postre2', cat: 'dulce', nombre: 'Mini postre 2 oz', img: 'postre2onz.webp',
      desc: 'El mismo postre en vaso más generoso, para cuando uno no alcanza.',
      precio: 3400, mayor: 2900, desde: 20, nota: 'Desde 20 und: $2.900', sabores: true, minSabor: 10, min: 10 },
    { id: 'degustacion', cat: 'dulce', nombre: 'Degustación', img: 'shots.webp',
      desc: 'Prueba los 5 sabores de mini postre: maracuyá, limón, fresa, Oreo y arequipe.',
      precio: 11000, desdeTxt: true, min: 1, paso: 1, nota: 'Ideal para probar',
      opciones: [{ n: '1 oz · 5 sabores', precio: 11000 }, { n: '2 oz · 5 sabores', precio: 16000 }, { n: '1 y 2 oz · 5 sabores', precio: 26000 }] },
    { id: 'malva', cat: 'dulce', nombre: 'Malvaviscos', img: 'malvaviscos.webp',
      desc: 'Malvavisco suave cubierto de chocolate y chispas de colores.',
      precio: 1400, min: 20, nota: 'Pedido mínimo 20 und' },
    { id: 'pancakes', cat: 'dulce', nombre: 'Mini pancakes', img: 'pancakes.webp',
      desc: 'Suaves mini pancakes con Oreo, fresa o los dos. Oreo $3.800 · Fresa $4.000 · Fresa y Oreo $4.500.',
      precio: 3800, desdeTxt: true, min: 20, nota: 'Pedido mínimo 20 und',
      opciones: [{ n: 'Oreo', precio: 3800 }, { n: 'Fresa', precio: 4000 }, { n: 'Fresa y Oreo', precio: 4500 }] },
    { id: 'brownie', cat: 'dulce', nombre: 'Brownie', img: 'brownie.webp',
      desc: 'Suave brownie de cocoa, coronado con arequipe.',
      precio: 3500, min: 20, nota: 'Pedido mínimo 20 und' },
    { id: 'arroz', cat: 'dulce', nombre: 'Arroz con leche', img: 'arrozconleche.webp',
      desc: 'Cremoso, dulce y con queso. Vaso de 2 oz. Con uvas pasas: $2.700.',
      precio: 2500, min: 30, nota: 'Pedido mínimo 30 und',
      opciones: [{ n: 'Sin uvas pasas', precio: 2500 }, { n: 'Con uvas pasas', precio: 2700 }] },
    { id: 'sandwich', cat: 'salado', nombre: 'Mini sándwiches', img: 'sandwich.webp',
      desc: 'Pan suave con pollo en crema, maicito, lechuga fresca y salsa de la casa.',
      precio: 2400, min: 30, nota: 'Pedido mínimo 30 und' },
    { id: 'hamburguesa', cat: 'salado', nombre: 'Mini hamburguesas', img: 'minihamburguesa.webp',
      desc: 'Pan suave, carne jugosa, queso derretido, lechuga fresca y tomate.',
      precio: 4700, min: 35, nota: 'Pedido mínimo 35 und' },
    { id: 'empanada', cat: 'salado', nombre: 'Empanadas', img: 'empanadas.webp',
      desc: 'De carne o pollo, masa doradita y crujiente. Incluyen ají. Cocidas $1.700 · Fritas $2.000. Más de 60 und: cocidas $1.500 · fritas $1.800.',
      precio: 1500, desdeTxt: true, min: 20, nota: 'Pedido mínimo 20 und', desde: 61,
      opciones: [
        { n: 'Carne · cocida', precio: 1700, mayor: 1500 }, { n: 'Pollo · cocida', precio: 1700, mayor: 1500 },
        { n: 'Carne · frita', precio: 2000, mayor: 1800 }, { n: 'Pollo · frita', precio: 2000, mayor: 1800 },
      ] },
    { id: 'crispetas', cat: 'salado', nombre: 'Crispetas', img: 'crispetas.webp',
      desc: 'Crujientes, en bolsita. Personalizadas con el logo de tu evento: $1.400.',
      precio: 1000, min: 20, nota: 'Pedido mínimo 20 und',
      opciones: [{ n: 'Sencillas', precio: 1000 }, { n: 'Personalizadas con logo', precio: 1400 }] },
  ],

  combos: {
    30: [
      { id: '1A', precio: 120000, items: ['30 mini postres 1 oz', '30 mini sándwiches'] },
      { id: '2A', precio: 150000, items: ['30 mini postres 1 oz', '30 mini sándwiches', '30 crispetas sencillas'] },
      { id: '3A', precio: 160000, items: ['30 mini postres 1 oz', '30 mini sándwiches', '30 malvaviscos'] },
      { id: '4A', precio: 210000, items: ['30 mini postres 1 oz', '30 mini sándwiches', '30 malvaviscos', '30 empanadas'], top: true },
    ],
    50: [
      { id: '1B', precio: 135000, items: ['50 mini postres 1 oz', '50 crispetas sencillas'] },
      { id: '2B', precio: 150000, items: ['50 mini postres 1 oz', '50 malvaviscos'] },
      { id: '3B', precio: 200000, items: ['50 mini postres 1 oz', '50 mini sándwiches'], top: true },
      { id: '4B', precio: 330000, items: ['50 mini postres 1 oz', '50 mini sándwiches', '50 malvaviscos', '50 crispetas personalizadas'] },
    ],
    100: [
      { id: '1C', precio: 350000, items: ['100 mini postres 1 oz', '100 empanadas'] },
      { id: '2C', precio: 400000, items: ['100 mini postres 1 oz', '100 mini sándwiches'], top: true },
      { id: '3C', precio: 620000, items: ['100 mini postres 1 oz', '50 mini hamburguesas', '50 mini sándwiches', '60 empanadas'] },
    ],
  },
  comboImg: { 30: 'combo30.webp', 50: 'combo50.webp', 100: 'combo100.webp' },

  finde: [
    { id: 'fcrema', nombre: 'Fresas con crema', img: 'fresascrema.webp', precios: '9 oz $12.000 · 12 oz $14.000', precio: 12000,
      opciones: [{ n: '9 oz', precio: 12000 }, { n: '12 oz', precio: 14000 }] },
    { id: 'fbrownie', nombre: 'Fresas con brownie', img: 'fresasbrownie.webp', precios: '9 oz $14.000 · 12 oz $16.000', precio: 14000,
      opciones: [{ n: '9 oz', precio: 14000 }, { n: '12 oz', precio: 16000 }] },
    { id: 'foreo', nombre: 'Fresas con Oreo', img: 'fresasoreo.webp', precios: '9 oz $13.000 · 12 oz $15.000', precio: 13000,
      opciones: [{ n: '9 oz', precio: 13000 }, { n: '12 oz', precio: 15000 }] },
    { id: 'postre8', nombre: 'Postre 8 oz', img: 'postremaracuya.webp', precios: '$8.000 · por 12: $6.000 c/u',
      precio: 8000, mayor: 6000, desde: 12, sabores: true },
  ],

  resenas: [
    { texto: 'Nos encantó, muy deliciosos, se acabaron súper rápido. A la gente le gustó demasiado.', autor: 'Cony C.' },
    { texto: 'Muy delicioso todo, mil gracias. Cumplieron mis expectativas.', autor: 'Danna K.' },
    { texto: 'Me arrepentí de no haberles pedido más sabores y más cantidad. Todos quedaron encantados.', autor: 'Paola G.' },
    { texto: 'Nos gustaron mucho, a nuestros invitados también. Muy buen servicio.', autor: 'Daniel' },
    { texto: '¡Los postres estaban deliciosos! Apenas era la cantidad, todos quedaban antojados. 100% recomendados, es la primera vez que los adquiría con ustedes 🤩', autor: 'Cliente · WhatsApp' },
    { texto: 'Estaban muy ricos los postres, y los sándwiches ni qué decir. Muchas gracias 🙌', autor: 'Cliente · WhatsApp' },
    { texto: 'Todo excelente, los postres gustaron demasiado 🥰 Muchas gracias.', autor: 'Cliente · WhatsApp' },
    { texto: 'Excelente, me encantaron. Muchísimas gracias.', autor: 'Cliente · WhatsApp' },
    { texto: 'Muy ricos, muchas gracias 😋', autor: 'Cliente · WhatsApp' },
  ],
};

DA.fmt = n => '$' + Math.round(n).toLocaleString('es-CO');
DA.link = (txt = 'Hola! Vengo de la página web y quiero cotizar un pedido 😊') =>
  `https://wa.me/${DA.wa}?text=${encodeURIComponent(txt)}`;
DA.unit = (p, cant) => (p.mayor && cant >= p.desde ? p.mayor : p.precio);
DA.prod = id => DA.eventos.find(p => p.id === id) || DA.finde.find(p => p.id === id);
DA.waIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.7.3 1.26.49 1.7.63.71.22 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35M12.05 21.78h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41"/></svg>';

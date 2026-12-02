/* LIBREX — catálogo oficial de categorías y subcategorías (versión para el navegador: window.CATALOGO_LIBREX).
   Es el mismo contenido que server/catalogo.js; si lo amplías, actualiza ambos. */
(function () {
// Notas del catálogo original:
// Para ampliarlo basta con añadir entradas: el servidor las inserta al arrancar y NUNCA borra ni renombra datos
// existentes (la clave es el slug, que se genera a partir del nombre). "palabras" alimenta el buscador de categorías.
// Formato: [nombre, descripción, palabras relacionadas, [[subcategoría, palabras relacionadas], ...]]

function slug(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const DATOS = [
    ['Tecnología', 'Dispositivos y productos tecnológicos para el día a día.',
        'tecnologia electronica gadgets aparatos digital tech', [
        ['Accesorios tecnológicos', 'cables adaptadores soportes gadgets bases hub'],
        ['Cámaras y fotografía', 'camara foto fotografia lente trípode tripode gopro drone video'],
        ['Audio y sonido', 'parlante bocina altavoz microfono bafle barra de sonido'],
        ['Smartwatches', 'reloj inteligente smartwatch pulsera fitness smartband'],
        ['Dispositivos electrónicos', 'electronica proyector drone gadget aparato'],
        ['Otros productos tecnológicos', 'tecnologia varios']]],
    ['Celulares y tablets', 'Encuentra dispositivos móviles y sus complementos.',
        'celular telefono movil smartphone tableta', [
        ['Celulares', 'celular telefono smartphone movil iphone android samsung xiaomi'],
        ['Tablets', 'tablet tableta ipad pantalla tactil'],
        ['Fundas y protectores', 'funda case protector pantalla vidrio templado mica carcasa'],
        ['Cargadores', 'cargador cable power bank bateria portatil carga rapida usb'],
        ['Audífonos', 'audifonos auriculares airpods earbuds manos libres headset'],
        ['Accesorios móviles', 'soporte selfie palo tripode pop socket holder']]],
    ['Computadoras y accesorios', 'Equipos informáticos, componentes y periféricos.',
        'computadora computador ordenador pc informatica perifericos', [
        ['Laptops', 'laptop portatil notebook computadora portatil macbook ultrabook'],
        ['Computadoras de escritorio', 'pc desktop torre cpu all in one escritorio gamer'],
        ['Monitores', 'monitor pantalla display lcd led curvo'],
        ['Teclados y ratones', 'teclado mouse raton mousepad gamer inalambrico'],
        ['Componentes de PC', 'procesador ram memoria tarjeta grafica gpu placa madre fuente cooler ventilador'],
        ['Almacenamiento', 'disco duro ssd hdd usb pendrive memoria sd microsd nas'],
        ['Impresoras', 'impresora tinta toner escaner cartucho multifuncional'],
        ['Accesorios informáticos', 'webcam hub hdmi router mochila laptop base cooler']]],
    ['Ropa y accesorios', 'Prendas, complementos y artículos personales.',
        'ropa vestimenta moda prendas', [
        ['Ropa para hombre', 'camisa pantalon polera camiseta chaqueta jean caballero varon'],
        ['Ropa para mujer', 'vestido blusa falda dama polera jean enamorado'],
        ['Ropa infantil', 'ninos ninas bebe infantil uniforme juvenil'],
        ['Calzados', 'zapatos zapatillas tenis botas sandalias calzado'],
        ['Mochilas y bolsos', 'mochila bolso cartera maleta bolsa riñonera'],
        ['Relojes', 'reloj pulsera analogico digital'],
        ['Accesorios de moda', 'gafas lentes cinturon gorra bufanda joyas collar anillo']]],
    ['Hogar y muebles', 'Artículos para equipar, decorar y organizar espacios.',
        'hogar casa muebles decoracion', [
        ['Muebles', 'sofa mesa silla cama ropero escritorio estante comedor'],
        ['Decoración', 'cuadro adorno espejo alfombra cortinas decorativo'],
        ['Iluminación', 'lampara foco led luz luminaria'],
        ['Organización', 'organizador caja cajonera repisa almacenaje'],
        ['Jardín', 'planta maceta jardineria manguera parrilla exterior'],
        ['Cocina', 'utensilios ollas sartenes vajilla cubiertos menaje'],
        ['Artículos para el hogar', 'sabanas almohada toalla limpieza escoba hogar']]],
    ['Electrodomésticos', 'Equipos y aparatos para facilitar las tareas diarias.',
        'electrodomesticos aparatos linea blanca', [
        ['Refrigeradores', 'refrigerador heladera nevera freezer congelador frigorifico'],
        ['Lavadoras', 'lavadora lavarropas secadora centrifuga'],
        ['Cocinas', 'cocina horno anafe estufa gas'],
        ['Microondas', 'microondas horno'],
        ['Licuadoras', 'licuadora batidora procesadora extractor jugos'],
        ['Ventiladores', 'ventilador aire acondicionado calefactor climatizador'],
        ['Otros electrodomésticos', 'plancha aspiradora freidora cafetera tostadora']]],
    ['Deportes', 'Equipamiento y accesorios para actividades deportivas.',
        'deporte deportivo ejercicio fitness', [
        ['Fútbol', 'futbol balon pelota guayos canilleras arco camiseta'],
        ['Bicicletas', 'bicicleta bici ciclismo mtb casco ruta'],
        ['Gimnasio', 'pesas mancuernas banco fitness colchoneta barra gym'],
        ['Deportes al aire libre', 'camping carpa senderismo pesca montana escalada'],
        ['Accesorios deportivos', 'guantes botella rodilleras cronometro munequeras'],
        ['Otros deportes', 'basquet baloncesto voley natacion tenis boxeo patines skate']]],
    ['Juguetes y entretenimiento', 'Artículos recreativos, juegos y entretenimiento.',
        'juguetes juegos diversion entretenimiento ocio', [
        ['Juguetes', 'munecos peluches lego bloques carritos juguete'],
        ['Juegos de mesa', 'ajedrez cartas monopoly rompecabezas domino juego de mesa'],
        ['Videojuegos', 'juegos ps5 ps4 xbox nintendo pc mando gamer videojuego'],
        ['Consolas', 'playstation xbox switch nintendo consola retro'],
        ['Figuras coleccionables', 'funko anime figura action figure coleccion muneco'],
        ['Instrumentos musicales', 'guitarra piano teclado bateria violin ukelele flauta musica']]],
    ['Vehículos y accesorios', 'Vehículos, repuestos y complementos.',
        'vehiculos autos transporte motor', [
        ['Automóviles', 'auto carro coche camioneta vagoneta automovil'],
        ['Motocicletas', 'moto motocicleta scooter motoneta'],
        ['Bicicletas', 'bicicleta bici ciclismo mtb'],
        ['Repuestos', 'repuesto llantas neumaticos bateria frenos aceite filtro'],
        ['Accesorios para vehículos', 'alarma fundas asientos gps radio portaequipaje tapetes'],
        ['Herramientas automotrices', 'gata llave de ruedas compresor scanner cables de arranque']]],
    ['Herramientas y materiales', 'Equipamiento para trabajos, reparaciones y proyectos.',
        'herramientas materiales construccion ferreteria bricolaje', [
        ['Herramientas manuales', 'martillo destornillador llave alicate serrucho'],
        ['Herramientas eléctricas', 'taladro amoladora sierra lijadora soldadora atornillador'],
        ['Materiales de construcción', 'cemento ladrillo fierro pintura madera ceramica'],
        ['Electricidad', 'cable interruptor tomacorriente focos tablero enchufe'],
        ['Plomería', 'tuberia grifo llave de agua pvc cano fontaneria'],
        ['Equipamiento de taller', 'banco de trabajo compresor prensa tornillo gabinete']]],
    ['Libros y educación', 'Material de estudio, lectura y aprendizaje.',
        'libros educacion estudio lectura aprendizaje', [
        ['Libros', 'novela texto literatura lectura ebook'],
        ['Material escolar', 'mochila escolar uniforme colegio utiles escuela'],
        ['Material universitario', 'universidad apuntes manuales calculadora facultad'],
        ['Cuadernos y papelería', 'cuaderno lapicero boligrafo carpeta agenda papeleria'],
        ['Material educativo', 'didactico laminas mapas ciencia pizarra'],
        ['Cursos y recursos físicos de aprendizaje', 'curso guia kit idiomas manual aprendizaje']]],
    ['Otros productos', 'Descubre artículos que no pertenecen a las categorías anteriores.',
        'otros varios miscelanea diversos', [
        ['Coleccionables', 'monedas estampillas cromos memorabilia coleccion'],
        ['Antigüedades', 'antiguo antiguedad vintage reliquia retro'],
        ['Arte y manualidades', 'pintura lienzo artesania tejido manualidad arte'],
        ['Productos variados', 'varios surtido diversos'],
        ['Otros artículos', 'otros articulos']]]
];

window.CATALOGO_LIBREX = DATOS.map(([nombre, descripcion, palabras, subs], i) => ({
    slug: slug(nombre), nombre, descripcion, palabras, orden: i + 1,
    subs: subs.map(([n, p], j) => ({ slug: slug(n), nombre: n, palabras: p, orden: j + 1 }))
}));
})();

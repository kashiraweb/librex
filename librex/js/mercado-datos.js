/* LIBREX — Mercado: datos de DEMOSTRACIÓN (solo para definir la parte visual).
   Edita este archivo para cambiar los productos de ejemplo. */
(function () {
    'use strict';
    // Imagen de muestra: degradado + círculo, generada en el navegador (no requiere archivos)
    const img = (a, b, n = 1) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='400' height='300' fill='url(#g)'/><circle cx='${150 + n * 40}' cy='150' r='${50 + n * 6}' fill='none' stroke='white' stroke-opacity='.55' stroke-width='4'/></svg>`);
    const dia = (n) => new Date(Date.now() - n * 864e5).toISOString();
    const P = (id, nombre, categoria, estado, precio, anterior, dep, ciudad, vendedor, vid, col, extra = {}) => ({
        id, nombre, categoria, estado, precio, precioAnterior: anterior, departamento: dep, ciudad, ubicacion: ciudad + ', ' + dep,
        vendedor, vendedorId: vid, imagen: col ? img(col[0], col[1]) : null,
        imagenes: col ? [img(col[0], col[1], 1), img(col[1], col[0], 2), img(col[0], '#06122d', 3)] : [],
        disponible: true, destacado: false, fecha: dia(id), vendedorDesde: dia(200 + id * 9),
        descripcion: 'Producto en buen estado. Escríbeme para coordinar la entrega o resolver cualquier duda.', caracteristicas: {}, ...extra });
    window.MERCADO_DEMO = [
        P(1, 'Laptop Lenovo ThinkPad T14 16GB RAM', 'computadoras', 'usado', 2500, 3000, 'Cochabamba', 'Cochabamba', 'ana', 1, ['#0066FF', '#00E5FF'], { destacado: true, caracteristicas: { Marca: 'Lenovo', Modelo: 'T14', Color: 'Negro', Almacenamiento: '512 GB SSD' }, descripcion: 'Equipo en excelente estado, ideal para estudio y trabajo.\nIncluye cargador original.' }),
        P(2, 'iPhone 13 128GB azul', 'celulares', 'como_nuevo', 3200, null, 'Santa Cruz', 'Santa Cruz de la Sierra', 'carlos', 2, ['#6a11cb', '#2575fc'], { destacado: true, caracteristicas: { Marca: 'Apple', Modelo: 'iPhone 13', Color: 'Azul' } }),
        P(3, 'Bicicleta montañera aro 29', 'deportes', 'usado', 850, 1000, 'La Paz', 'El Alto', 'ana', 1, ['#00c6ff', '#0072ff']),
        P(4, 'Sofá de 3 plazas gris', 'hogar', 'usado', 1200, null, 'Cochabamba', 'Sacaba', 'carlos', 2, ['#134e5e', '#71b280']),
        P(5, 'Taladro percutor Bosch con brocas', 'herramientas', 'nuevo', 420, null, 'Oruro', 'Oruro', 'ana', 1, ['#42275a', '#734b6d'], { caracteristicas: { Marca: 'Bosch', Potencia: '750 W' } }),
        P(6, 'Cafetera espresso (para reparar)', 'electrodomesticos', 'reparar', 150, null, 'Tarija', 'Tarija', 'carlos', 2, ['#1e3c72', '#2a5298']),
        P(7, 'Libro Cálculo de Stewart 8va edición', 'libros', 'usado', 180, 220, 'Cochabamba', 'Quillacollo', 'ana', 1, ['#0f2027', '#2c5364'], { destacado: true }),
        P(8, 'Consola retro con 2 controles', 'juguetes', 'usado', 300, null, 'Potosí', 'Potosí', 'carlos', 2, ['#3a1c71', '#d76d77'], { disponible: false }),
        P(9, 'Auriculares Bluetooth Sony', 'tecnologia', 'nuevo', 199, null, 'Cochabamba', 'Cochabamba', 'ana', 1, null, { caracteristicas: { Marca: 'Sony' } }),
        P(10, 'Casaca de cuero talla M', 'ropa', 'como_nuevo', 260, 340, 'La Paz', 'La Paz', 'carlos', 2, ['#005c97', '#363795']),
        P(11, 'Monitor 24" Full HD', 'computadoras', 'nuevo', 980, 1150, 'Santa Cruz', 'Warnes', 'ana', 1, ['#0052D4', '#65C7F7'], { destacado: true, caracteristicas: { Marca: 'LG', Resolución: '1920×1080' } }),
        P(12, 'Juego de llaves y dados 40 piezas', 'herramientas', 'nuevo', 230, null, 'Beni', 'Trinidad', 'carlos', 2, ['#232526', '#414345']),
        P(13, 'Camioneta Toyota Hilux 2015', 'vehiculos', 'usado', 185000, null, 'Chuquisaca', 'Sucre', 'ana', 1, ['#16222A', '#3A6073'], { caracteristicas: { Marca: 'Toyota', Modelo: 'Hilux', Año: '2015' } }),
        P(14, 'Pelota de fútbol profesional', 'deportes', 'nuevo', 90, null, 'Pando', 'Cobija', 'carlos', 2, ['#11998e', '#38ef7d'])
    ];

    // Productos publicados desde la pantalla Publicar (se guardan en el navegador)
    try {
        const propias = JSON.parse(localStorage.getItem('librex_publicaciones') || '[]');
        if (Array.isArray(propias)) window.MERCADO_DEMO.push(...propias);
    } catch { /* sin almacenamiento */ }
})();

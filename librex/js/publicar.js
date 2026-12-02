/* LIBREX — Publicar producto (versión visual: sin servidor ni base de datos) */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (enlaces con el resto del proyecto) =====
    const CFG = {
        inicio: 'inicio.html',            // botón "Volver al inicio"
        mercado: 'mercado.html',          // botón "Ir a Mercado"
        acceso: 'auth.html',              // sin sesión vuelve al acceso
        sesionKey: 'librex_sesion',       // misma clave que guarda js/auth.js
        bdKey: 'librex_publicar_bd',      // borradores (se conservan al recargar)
        pubKey: 'librex_publicaciones'    // publicaciones: Mercado e Inicio las leen de aquí
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    let sesion = null;
    try { sesion = localStorage.getItem(CFG.sesionKey); } catch { /* sin almacenamiento */ }
    if (!sesion) { location.replace(CFG.acceso); return; }

    const $ = (id) => document.getElementById(id);
    const ETAPAS = ['Fotografías', 'Información', 'Clasificación', 'Precio y ubicación', 'Vista previa'];
    const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    const CONDICIONES = [
        ['nuevo', 'Nuevo', 'Sin uso, en su empaque o con etiquetas.'],
        ['como_nuevo', 'Como nuevo', 'Usado muy pocas veces, sin señales de uso.'],
        ['usado', 'Usado', 'Funciona bien, con señales normales de uso.'],
        ['para_reparar', 'Para reparar', 'Necesita arreglo o se vende por piezas.']
    ];
    const ETIQUETA = { fotos: 'al menos una fotografía', nombre: 'el nombre', descripcion: 'la descripción', categoria: 'la categoría', subcategoria: 'la subcategoría',
        condicion: 'la condición', precio: 'el precio', precioAnt: 'el precio anterior', departamento: 'el departamento', ciudad: 'la ciudad o municipio' };
    const TAG = /<\/?[a-z!?][^>]*>/i;

        // ===== CATÁLOGO (en el proyecto real vendrá de js/categorias.json, fuente única) =====
    const CATALOGO = {"categorias":[{"id":"tecnologia","nombre":"Tecnología","subcategorias":[{"id":"audio-y-sonido","nombre":"Audio y sonido"},{"id":"camaras-y-fotografia","nombre":"Cámaras y fotografía"},{"id":"televisores-y-video","nombre":"Televisores y video"},{"id":"consolas-y-videojuegos","nombre":"Consolas y videojuegos"},{"id":"domotica-y-hogar-inteligente","nombre":"Domótica y hogar inteligente"},{"id":"relojes-inteligentes","nombre":"Relojes inteligentes"},{"id":"drones","nombre":"Drones"},{"id":"otros-de-tecnologia","nombre":"Otros de tecnología"}],"sugeridas":["Color","Capacidad","Conectividad","Garantía"]},{"id":"celulares-y-tablets","nombre":"Celulares y tablets","subcategorias":[{"id":"celulares","nombre":"Celulares"},{"id":"tablets","nombre":"Tablets"},{"id":"accesorios-para-celulares","nombre":"Accesorios para celulares"},{"id":"cargadores-y-cables","nombre":"Cargadores y cables"},{"id":"fundas-y-protectores","nombre":"Fundas y protectores"},{"id":"repuestos","nombre":"Repuestos"}],"sugeridas":["Almacenamiento","RAM","Color","Batería"]},{"id":"computadoras-y-accesorios","nombre":"Computadoras y accesorios","subcategorias":[{"id":"laptops","nombre":"Laptops"},{"id":"computadoras-de-escritorio","nombre":"Computadoras de escritorio"},{"id":"monitores","nombre":"Monitores"},{"id":"teclados-y-ratones","nombre":"Teclados y ratones"},{"id":"componentes-de-pc","nombre":"Componentes de PC"},{"id":"almacenamiento","nombre":"Almacenamiento"},{"id":"impresoras","nombre":"Impresoras"},{"id":"accesorios-informaticos","nombre":"Accesorios informáticos"}],"sugeridas":["Procesador","RAM","Almacenamiento","Pantalla"]},{"id":"ropa-y-accesorios","nombre":"Ropa y accesorios","subcategorias":[{"id":"ropa-de-mujer","nombre":"Ropa de mujer"},{"id":"ropa-de-hombre","nombre":"Ropa de hombre"},{"id":"ropa-infantil","nombre":"Ropa infantil"},{"id":"calzado","nombre":"Calzado"},{"id":"bolsos-y-mochilas","nombre":"Bolsos y mochilas"},{"id":"relojes-y-joyeria","nombre":"Relojes y joyería"},{"id":"gafas-y-accesorios","nombre":"Gafas y accesorios"}],"sugeridas":["Talla","Color","Material","Género"]},{"id":"hogar-y-muebles","nombre":"Hogar y muebles","subcategorias":[{"id":"muebles","nombre":"Muebles"},{"id":"decoracion","nombre":"Decoración"},{"id":"cocina-y-comedor","nombre":"Cocina y comedor"},{"id":"dormitorio-y-ropa-de-cama","nombre":"Dormitorio y ropa de cama"},{"id":"iluminacion","nombre":"Iluminación"},{"id":"jardin-y-exteriores","nombre":"Jardín y exteriores"},{"id":"organizacion-y-almacenaje","nombre":"Organización y almacenaje"}],"sugeridas":["Color","Material","Dimensiones"]},{"id":"electrodomesticos","nombre":"Electrodomésticos","subcategorias":[{"id":"refrigeracion","nombre":"Refrigeración"},{"id":"cocinas-y-microondas","nombre":"Cocinas y microondas"},{"id":"lavado-y-secado","nombre":"Lavado y secado"},{"id":"climatizacion","nombre":"Climatización"},{"id":"pequenos-electrodomesticos","nombre":"Pequeños electrodomésticos"},{"id":"aspiradoras-y-limpieza","nombre":"Aspiradoras y limpieza"}],"sugeridas":["Capacidad","Potencia","Color","Garantía"]},{"id":"deportes","nombre":"Deportes","subcategorias":[{"id":"futbol","nombre":"Fútbol"},{"id":"ciclismo","nombre":"Ciclismo"},{"id":"fitness-y-gimnasio","nombre":"Fitness y gimnasio"},{"id":"camping-y-aire-libre","nombre":"Camping y aire libre"},{"id":"deportes-de-raqueta","nombre":"Deportes de raqueta"},{"id":"natacion-y-acuaticos","nombre":"Natación y acuáticos"},{"id":"ropa-deportiva","nombre":"Ropa deportiva"}],"sugeridas":["Talla","Color","Material"]},{"id":"juguetes-y-entretenimiento","nombre":"Juguetes y entretenimiento","subcategorias":[{"id":"juguetes","nombre":"Juguetes"},{"id":"juegos-de-mesa","nombre":"Juegos de mesa"},{"id":"instrumentos-musicales","nombre":"Instrumentos musicales"},{"id":"coleccionables","nombre":"Coleccionables"},{"id":"articulos-para-fiestas","nombre":"Artículos para fiestas"},{"id":"peluches","nombre":"Peluches"}],"sugeridas":["Edad recomendada","Material","Piezas"]},{"id":"vehiculos-y-accesorios","nombre":"Vehículos y accesorios","subcategorias":[{"id":"autos","nombre":"Autos"},{"id":"motos","nombre":"Motos"},{"id":"repuestos-y-autopartes","nombre":"Repuestos y autopartes"},{"id":"accesorios-para-vehiculos","nombre":"Accesorios para vehículos"},{"id":"llantas-y-neumaticos","nombre":"Llantas y neumáticos"},{"id":"audio-y-gps-vehicular","nombre":"Audio y GPS vehicular"}],"sugeridas":["Año","Kilometraje","Transmisión","Combustible"]},{"id":"herramientas-y-materiales","nombre":"Herramientas y materiales","subcategorias":[{"id":"herramientas-electricas","nombre":"Herramientas eléctricas"},{"id":"herramientas-manuales","nombre":"Herramientas manuales"},{"id":"materiales-de-construccion","nombre":"Materiales de construcción"},{"id":"ferreteria","nombre":"Ferretería"},{"id":"pinturas-y-acabados","nombre":"Pinturas y acabados"},{"id":"seguridad-industrial","nombre":"Seguridad industrial"},{"id":"equipos-de-medicion","nombre":"Equipos de medición"}],"sugeridas":["Potencia","Material","Dimensiones"]},{"id":"libros-y-educacion","nombre":"Libros y educación","subcategorias":[{"id":"libros","nombre":"Libros"},{"id":"textos-universitarios","nombre":"Textos universitarios"},{"id":"material-escolar","nombre":"Material escolar"},{"id":"cursos-y-material-didactico","nombre":"Cursos y material didáctico"},{"id":"idiomas","nombre":"Idiomas"},{"id":"utiles-de-oficina","nombre":"Útiles de oficina"}],"sugeridas":["Autor","Editorial","Año","Idioma"]},{"id":"otros-productos","nombre":"Otros productos","subcategorias":[],"sugeridas":["Color","Tamaño","Material"]}],"departamentos":[{"nombre":"Cochabamba","ciudades":["Cochabamba","Sacaba","Quillacollo","Colcapirhua","Tiquipaya","Vinto","Sipe Sipe","Punata","Cliza","Villa Tunari"]},{"nombre":"La Paz","ciudades":["La Paz","El Alto","Viacha","Achocalla","Copacabana","Coroico","Desaguadero"]},{"nombre":"Santa Cruz","ciudades":["Santa Cruz de la Sierra","Montero","Warnes","La Guardia","Cotoca","Camiri","San Ignacio de Velasco"]},{"nombre":"Oruro","ciudades":["Oruro","Caracollo","Huanuni","Challapata"]},{"nombre":"Potosí","ciudades":["Potosí","Uyuni","Villazón","Tupiza","Llallagua"]},{"nombre":"Chuquisaca","ciudades":["Sucre","Monteagudo","Camargo","Villa Serrano"]},{"nombre":"Tarija","ciudades":["Tarija","Yacuiba","Villa Montes","Bermejo"]},{"nombre":"Beni","ciudades":["Trinidad","Riberalta","Guayaramerín","San Borja","Rurrenabaque"]},{"nombre":"Pando","ciudades":["Cobija","Porvenir","Filadelfia"]}]};

    let cat = CATALOGO;
    const conf = { maxFotos: 8, maxMb: 5 };
    const usuario = sesion;
    const nuevo = () => ({ id: null, fotos: [], subiendo: 0, nombre: '', descripcion: '', marca: '', modelo: '', caracteristicas: [], categoria: '', subcategoria: '',
        condicion: '', disponibilidad: 'disponible', precio: '', tipoPrecio: 'fijo', oferta: false, precioAnt: '', departamento: '', ciudad: '', zona: '' });
    let P = nuevo(), etapa = 1, sucio = false, ocupado = false, publicado = null;
    const mostrados = new Set();
    let primera = true;

    // ===== Utilidades =====
    function h(tag, props, ...hijos) {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(props || {})) {
            if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v === true ? '' : v);
        }
        for (const c of hijos.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
        return e;
    }
    const ICO = {
        check: '<path d="M20 6L9 17l-5-5"/>', left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
        star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        swap: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15"/>',
        pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>',
        x: '<path d="M18 6L6 18M6 6l12 12"/>', tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><circle cx="7" cy="7" r="1.5"/>'
    };
    function ico(n) {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICO[n];
        return s;
    }
    const fmt = (c) => 'Bs ' + (c / 100).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    function aCent(s) {
        s = String(s).trim().replace(',', '.');
        if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
        const c = Math.round(parseFloat(s) * 100);
        return c > 0 && c <= 1e9 ? c : null;
    }
    const deCent = (c) => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','));
    function limpiarPrecio(v) {
        v = v.replace(/[^\d.,]/g, '');
        const i = v.search(/[.,]/);
        return i < 0 ? v : v.slice(0, i + 1) + v.slice(i + 1).replace(/[.,]/g, '').slice(0, 2);
    }
    const nombreCat = (id) => (cat.categorias.find((c) => c.id === id) || {}).nombre || '';
    const subsDe = (id) => (cat.categorias.find((c) => c.id === id) || { subcategorias: [] }).subcategorias;
    const nombreSub = (c, s) => (subsDe(c).find((x) => x.id === s) || {}).nombre || '';
    const carsValidas = () => P.caracteristicas.map((c) => ({ nombre: c.nombre.trim(), valor: c.valor.trim() })).filter((c) => c.nombre && c.valor);

    let tAviso = 0;
    function aviso(texto, tipo) {
        const el = h('div', { class: 'pub-toast ' + (tipo || ''), text: texto });
        $('avisos').append(el);
        setTimeout(() => el.remove(), 4200);
    }

    // ===== Ventanas propias (sin alert/confirm del navegador) =====
    function modal({ titulo, texto, contenido, botones, ancha, noEsc }) {
        return new Promise((res) => {
            const previo = document.activeElement;
            const fondo = h('div', { class: 'pub-modal-bg' });
            const cerrar = (v) => { fondo.remove(); document.removeEventListener('keydown', tecla); if (previo && previo.focus) previo.focus(); res(v); };
            const tecla = (e) => { if (e.key === 'Escape' && !noEsc) cerrar(undefined); };
            const caja = h('div', { class: 'pub-modal' + (ancha ? ' ancha' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo || 'Ventana' },
                titulo && h('h2', { text: titulo }), texto && h('p', { text: texto }), contenido,
                h('div', { class: 'pub-modal-btns' }, botones.map((b) => h('button', { type: 'button', class: 'btn ' + (b.clase || 'btn-ghost'),
                    onclick: async () => { if (b.fn && (await b.fn()) === false) return; cerrar(b.val); } }, b.txt))));
            fondo.append(caja);
            fondo.addEventListener('mousedown', (e) => { if (e.target === fondo && !noEsc) cerrar(undefined); });
            document.addEventListener('keydown', tecla);
            document.body.append(fondo);
            (caja.querySelector('input') || caja.querySelector('button')).focus();
        });
    }

    // ===== DATOS LOCALES: sin servidor ni base de datos =====
    // Los borradores se guardan en el navegador (localStorage) y las fotografías se reducen para que quepan.
    // Al publicar, el producto pasa a `librex_publicaciones`, que leen Mercado e Inicio.
    // Al conectar el servidor, solo hay que sustituir la función `api` por llamadas fetch reales a /api/productos (mismas rutas y formas).
    const BD = (() => {
        let d = { sig: 1, fotoSig: 1, productos: [] };
        try { const g = JSON.parse(localStorage.getItem(CFG.bdKey) || 'null'); if (g && Array.isArray(g.productos)) d = g; } catch { /* ignorar */ }
        return { sig: d.sig || 1, fotoSig: d.fotoSig || 1, productos: new Map(d.productos.map((p) => [p.id, p])) };
    })();
    function guardarBD() {
        try { localStorage.setItem(CFG.bdKey, JSON.stringify({ sig: BD.sig, fotoSig: BD.fotoSig, productos: [...BD.productos.values()] })); return true; } catch { return false; }
    }
    const SIN_ESPACIO = { estado: 507, error: 'No hay espacio en el navegador para guardar más. Prueba con menos o con menos fotografías.' };
    // Reduce la fotografía (máx. 1000 px, JPG) y la devuelve como dirección de datos: sobrevive a recargar la página
    function reducirFoto(archivo) {
        return new Promise((ok, mal) => {
            const url = URL.createObjectURL(archivo), img = new Image();
            img.onload = () => {
                const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
                const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.78));
            };
            img.onerror = () => { URL.revokeObjectURL(url); mal({ estado: 400, error: 'No pudimos leer la imagen.' }); };
            img.src = url;
        });
    }
    const CAT_MERCADO = { 'celulares-y-tablets': 'celulares', 'computadoras-y-accesorios': 'computadoras', 'ropa-y-accesorios': 'ropa', 'hogar-y-muebles': 'hogar',
        'juguetes-y-entretenimiento': 'juguetes', 'vehiculos-y-accesorios': 'vehiculos', 'herramientas-y-materiales': 'herramientas', 'libros-y-educacion': 'libros', 'otros-productos': 'otros' };
    // Convierte el producto al formato del catálogo de Mercado y lo guarda como publicación
    function registrarPublicacion(p) {
        const car = {};
        if (p.marca.trim()) car.Marca = p.marca.trim();
        if (p.modelo.trim()) car.Modelo = p.modelo.trim();
        p.caracteristicas.forEach((c) => { const n = c.nombre.trim(), v = c.valor.trim(); if (n && v) car[n] = v; });
        const ant = p.precioAntCent || null, ahoraISO = new Date().toISOString();
        const reg = { id: 1000 + p.id, nombre: p.nombre.trim(), categoria: CAT_MERCADO[p.categoria] || p.categoria, subcategoria: p.subcategoria || '', estado: p.condicion === 'para_reparar' ? 'reparar' : p.condicion,
            precio: p.precioCent / 100, precioAnterior: ant ? ant / 100 : null, departamento: p.departamento, ciudad: p.ciudad.trim(), ubicacion: p.ciudad.trim() + ', ' + p.departamento,
            vendedor: usuario, vendedorId: 'yo', imagen: p.fotos[0] ? p.fotos[0].url : null, imagenes: p.fotos.map((f) => f.url), disponible: p.disponibilidad === 'disponible',
            destacado: false, fecha: ahoraISO, vendedorDesde: ahoraISO, descripcion: p.descripcion.trim(), caracteristicas: car, propio: true };
        let lista = [];
        try { lista = JSON.parse(localStorage.getItem(CFG.pubKey) || '[]'); } catch { /* ignorar */ }
        lista = lista.filter((x) => x.id !== reg.id); lista.push(reg);
        try { localStorage.setItem(CFG.pubKey, JSON.stringify(lista)); return true; } catch { return false; }
    }
    const copia = (p) => ({ ...p, fotos: p.fotos.map((f) => ({ ...f })), caracteristicas: p.caracteristicas.map((c) => ({ ...c })) });
    const ahora = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
    async function api(ruta, opc = {}) {
        await new Promise((r) => setTimeout(r, 220));                       // simula la espera de la red
        const metodo = opc.method || 'GET';
        const [a, b, c] = ruta.split('?')[0].split('/').filter(Boolean).slice(1);
        const entrada = () => JSON.parse(opc.body);
        if (a === 'config') return conf;
        if (a === 'mios') return { productos: [...BD.productos.values()].filter((p) => p.estado === 'borrador').reverse().map(copia) };
        if (!a && metodo === 'POST') {
            const p = { ...entrada(), id: BD.sig++, estado: 'borrador', fotos: [], creadoEn: ahora() };
            BD.productos.set(p.id, p); guardarBD();
            return { producto: copia(p) };
        }
        const p = BD.productos.get(Number(a));
        if (!p) throw { estado: 404, error: 'No encontrado.' };
        if (!b) {
            if (metodo === 'DELETE') { BD.productos.delete(p.id); guardarBD(); return { ok: true }; }
            if (metodo === 'PUT') { Object.assign(p, entrada(), { id: p.id, estado: p.estado, fotos: p.fotos, creadoEn: p.creadoEn }); guardarBD(); }
            return { producto: copia(p) };
        }
        if (b === 'publicar') {
            p.estado = 'publicado'; p.publicadoEn = ahora();
            if (!registrarPublicacion(p)) { p.estado = 'borrador'; throw SIN_ESPACIO; }
            const salida = copia(p);
            BD.productos.delete(p.id); guardarBD();        // ya no es borrador: sus fotos viven en la publicación
            return { producto: salida };
        }
        if (b === 'fotos') {
            if (metodo === 'POST') {
                if (p.fotos.length >= conf.maxFotos) throw { estado: 409, error: `Máximo ${conf.maxFotos} fotografías por publicación.` };
                const f = { id: BD.fotoSig++, url: await reducirFoto(opc.body) };
                p.fotos.push(f);
                if (!guardarBD()) { p.fotos.pop(); throw SIN_ESPACIO; }
                return { foto: { ...f } };
            }
            if (metodo === 'PUT') { const { orden } = entrada(); p.fotos = orden.map((id) => p.fotos.find((f) => f.id === id)); guardarBD(); return { ok: true }; }
            if (metodo === 'DELETE') { p.fotos = p.fotos.filter((x) => x.id !== Number(c)); guardarBD(); return { ok: true }; }
        }
        throw { estado: 404, error: 'No encontrado.' };
    }
    const json = (metodo, cuerpo) => ({ method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

    // ===== Errores por etapa =====
    function errs(n) {
        const e = {};
        if (n === 1 && !P.fotos.length) e.fotos = 'Agrega al menos una fotografía para continuar';
        if (n === 2) {
            if (!P.nombre.trim()) e.nombre = 'Introduce el nombre de tu producto';
            else if (TAG.test(P.nombre)) e.nombre = 'No se permiten etiquetas HTML';
            if (!P.descripcion.trim()) e.descripcion = 'Describe las características de tu producto';
            else if (TAG.test(P.descripcion)) e.descripcion = 'No se permiten etiquetas HTML';
        }
        if (n === 3) {
            if (!P.categoria) e.categoria = 'Selecciona una categoría';
            else if (subsDe(P.categoria).length && !P.subcategoria) e.subcategoria = 'Selecciona una subcategoría';
            if (!P.condicion) e.condicion = 'Selecciona la condición de tu producto';
        }
        if (n === 4) {
            const c = aCent(P.precio);
            if (!c) e.precio = 'Introduce un precio válido';
            if (P.oferta) {
                const a = aCent(P.precioAnt);
                if (!a) e.precioAnt = 'Introduce el precio anterior';
                else if (c && a <= c) e.precioAnt = 'El precio anterior debe ser mayor que el precio actual';
            }
            if (!P.departamento) e.departamento = 'Selecciona un departamento';
            if (!P.ciudad.trim()) e.ciudad = 'Indica la ciudad o municipio';
        }
        return e;
    }
    const completa = (n) => !Object.keys(errs(n)).length;
    function pintarErrores() {
        document.querySelectorAll('[data-err]').forEach((p) => {
            const campo = p.dataset.err, msg = mostrados.has(campo) ? (errs(etapa)[campo] || '') : '';
            p.textContent = msg;
            const caja = p.closest('[data-campo]');
            if (caja) caja.classList.toggle('is-invalid', Boolean(msg));
        });
    }
    function mostrarErrores(e) {
        Object.keys(e).forEach((k) => mostrados.add(k));
        pintarErrores();
        const primero = document.querySelector('.pub-stage:not([hidden]) .is-invalid input, .pub-stage:not([hidden]) .is-invalid select, .pub-stage:not([hidden]) .is-invalid textarea');
        if (primero) primero.focus({ preventScroll: false });
    }

    // ===== Navegación entre etapas =====
    function ir(n) {
        if (n > etapa) {
            for (let k = 1; k < n; k++) {
                const e = errs(k);
                if (Object.keys(e).length) { if (k !== etapa) setEtapa(k); mostrarErrores(e); aviso('Completa los datos obligatorios para continuar.', 'error'); return; }
            }
        }
        setEtapa(n);
    }
    function setEtapa(n) {
        etapa = n;
        mostrados.clear();
        document.querySelectorAll('.pub-stage').forEach((s) => { s.hidden = Number(s.dataset.etapa) !== n; });
        $('estudio').dataset.etapa = String(n);
        if (n === 3) poblarSubs();
        if (n === 2) renderCars();
        actualizar();
        guardarSnapshot();
        const t = $('t' + n);
        t.focus({ preventScroll: true });
        if (primera) { primera = false; return; }
        $('pasos').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
    function pintarPasos() {
        const ol = $('pasos');
        ol.replaceChildren(...ETAPAS.map((nombre, i) => {
            const n = i + 1, actual = n === etapa, hecha = !actual && n < 5 && completa(n);
            const b = h('button', { type: 'button', 'aria-label': `Etapa ${n}: ${nombre}${hecha ? ' (completada)' : actual ? ' (actual)' : ''}`, 'aria-current': actual ? 'step' : null, onclick: () => ir(n) });
            if (hecha) b.append(ico('check')); else b.append(String(n));
            return h('li', { class: 'pub-step' + (actual ? ' is-current' : hecha ? ' is-done' : '') }, b, h('em', { text: nombre }));
        }));
        $('pasoActual').textContent = `Etapa ${etapa} de 5 · ${ETAPAS[etapa - 1]}`;
    }

    // ===== Lista de revisión =====
    function revision() {
        const sub = subsDe(P.categoria);
        return [
            { ok: P.fotos.length > 0, txt: 'Fotografías agregadas', falta: 'Agrega al menos una fotografía', e: 1 },
            { ok: Boolean(P.nombre.trim()), txt: 'Nombre registrado', falta: 'Falta el nombre', e: 2 },
            { ok: Boolean(P.descripcion.trim()), txt: 'Descripción completada', falta: 'Falta la descripción', e: 2 },
            { ok: Boolean(P.categoria), txt: 'Categoría seleccionada', falta: 'Selecciona una categoría', e: 3 },
            { ok: Boolean(P.categoria) && (!sub.length || Boolean(P.subcategoria)), txt: 'Subcategoría seleccionada', falta: 'Selecciona una subcategoría', e: 3 },
            { ok: Boolean(P.condicion), txt: 'Condición seleccionada', falta: 'Selecciona la condición', e: 3 },
            { ok: Boolean(aCent(P.precio)) && (!P.oferta || completa(4) || Boolean(aCent(P.precioAnt))), txt: 'Precio registrado', falta: 'Introduce un precio válido', e: 4 },
            { ok: Boolean(P.departamento && P.ciudad.trim()), txt: 'Ubicación registrada', falta: 'Indica departamento y ciudad', e: 4 }
        ];
    }

    // ===== Vista previa (tarjeta tipo Mercado) =====
    function datosPrevia() { return { ...cuerpo(), fotos: P.fotos }; }
    function vistaPrevia(d, completaVista) {
        const hay = d.fotos.length;
        let activa = 0;
        const img = h('img', { alt: 'Fotografía de ' + (d.nombre || 'tu producto') });
        const media = h('div', { class: 'pc-media' });
        const desc = d.precioAntCent && d.precioCent && d.precioAntCent > d.precioCent ? Math.round((1 - d.precioCent / d.precioAntCent) * 100) : 0;
        const ins = [];
        if (desc) ins.push(h('span', { class: 'pc-badge', text: `-${desc} %` }));
        const condTxt = (CONDICIONES.find((c) => c[0] === d.condicion) || [])[1];
        if (condTxt) ins.push(h('span', { class: 'pc-badge b2', text: condTxt }));
        if (d.disponibilidad === 'no_disponible') ins.push(h('span', { class: 'pc-badge b2', text: 'No disponible' }));
        if (ins.length) media.append(h('div', { class: 'pc-badges' }, ins));
        if (hay) { img.src = d.fotos[0].url; media.append(img); } else media.append('Sin fotografía');
        const thumbs = completaVista && hay > 1 ? h('div', { class: 'pc-thumbs' }, d.fotos.map((f, i) => h('button', { type: 'button', class: i === 0 ? 'on' : '', 'aria-label': 'Ver fotografía ' + (i + 1),
            onclick: (e) => { img.src = f.url; thumbs.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, h('img', { src: f.url, alt: '' })))) : null;
        const crumb = [nombreCat(d.categoria), nombreSub(d.categoria, d.subcategoria)].filter(Boolean).join(' › ');
        const ubic = [d.zona, d.ciudad, d.departamento].filter(Boolean).join(', ');
        const meta = h('div', { class: 'pc-meta' },
            ubic && h('span', {}, ico('pin'), ubic),
            completaVista && d.marca && h('span', {}, ico('tag'), 'Marca: ' + d.marca),
            completaVista && d.modelo && h('span', {}, 'Modelo: ' + d.modelo));
        return h('article', { class: 'pc' }, media, thumbs,
            h('div', { class: 'pc-body' },
                h('p', { class: 'pc-crumb', text: crumb || 'Categoría sin seleccionar' }),
                h('h4', { class: 'pc-title' + (d.nombre ? '' : ' vacio'), text: d.nombre || 'Nombre de tu producto' }),
                h('div', { class: 'pc-price' },
                    d.precioCent ? h('strong', { text: fmt(d.precioCent) }) : h('strong', { class: 'pc-vacio', text: 'Bs 0,00' }),
                    desc ? h('s', { text: fmt(d.precioAntCent) }) : null,
                    d.tipoPrecio === 'negociable' ? h('span', { class: 'neg', text: 'Precio negociable' }) : null),
                meta.children.length ? meta : null,
                completaVista && d.descripcion ? h('p', { class: 'pc-desc', text: d.descripcion }) : null,
                completaVista && d.caracteristicas.length ? h('dl', { class: 'pc-dl' }, d.caracteristicas.flatMap((c) => [h('dt', { text: c.nombre }), h('dd', { text: c.valor })])) : null));
    }

    function pintarVivo() {
        if (etapa < 5) $('vivoCard').replaceChildren(vistaPrevia(datosPrevia(), false));
        const r = revision(), n = r.filter((x) => x.ok).length;
        $('medTxt').textContent = `${n} de ${r.length} completado`;
        $('medBar').style.width = (n / r.length * 100) + '%';
    }
    function pintarFinal() {
        $('prevGrande').replaceChildren(vistaPrevia(datosPrevia(), true));
        $('lista').replaceChildren(...revision().map((x) => h('li', { class: x.ok ? '' : 'falta' },
            h('span', { class: 'm' }, x.ok ? ico('check') : ico('x')),
            h('span', {}, x.txt, x.ok ? null : h('small', { text: x.falta })),
            x.ok ? null : h('button', { type: 'button', onclick: () => setEtapa(x.e) }, 'Corregir'))));
    }

    function pintarBotones() {
        const ult = etapa === 5, r = revision(), faltan = r.filter((x) => !x.ok);
        $('btnAnt').textContent = ult ? 'Volver a editar' : 'Anterior';
        $('btnAnt').disabled = etapa === 1;
        $('btnSig').hidden = ult; $('btnPub').hidden = !ult;
        const f = $('falta');
        let txt, ok = false;
        if (ult) { ok = !faltan.length; txt = ok ? 'Todo listo. Pulsa «Publicar producto» para compartirlo en LIBREX.' : 'Aún falta: ' + faltan.map((x) => x.falta.toLowerCase()).join('; ') + '.'; }
        else {
            const e = Object.keys(errs(etapa));
            ok = !e.length;
            txt = ok ? (etapa === 4 ? 'Etapa completa. Continúa para revisar tu publicación.' : 'Etapa completa. Pulsa «Continuar».') : 'Falta: ' + e.map((k) => ETIQUETA[k]).join(', ') + '.';
        }
        f.textContent = txt; f.classList.toggle('ok', ok);
    }
    function actualizar() {
        pintarErrores(); pintarPasos(); pintarVivo(); pintarBotones();
        if (etapa === 5) pintarFinal();
        const desc = aCent(P.precio) && aCent(P.precioAnt) > aCent(P.precio);
        $('descCalc').hidden = !(P.oferta && desc);
        if (desc) $('descCalc').textContent = `Descuento calculado: ${Math.round((1 - aCent(P.precio) / aCent(P.precioAnt)) * 100)} %`;
        $('dispoAviso').textContent = P.disponibilidad === 'no_disponible' ? 'Marcado como no disponible: no aparecerá en Mercado hasta que lo cambies.' : 'Los productos no disponibles no aparecen en Mercado.';
        $('c-nombre').textContent = P.nombre.length + '/100';
        $('c-descripcion').textContent = P.descripcion.length + '/2000';
    }
    function cambio() { sucio = true; guardarSnapshot(); actualizar(); }

    // ===== Snapshot de sesión (conserva el progreso aunque se recargue la pestaña) =====
    const claveSnap = () => 'librex.pub.' + usuario;
    function guardarSnapshot() {
        try { const { fotos, subiendo, ...resto } = P; sessionStorage.setItem(claveSnap(), JSON.stringify({ P: resto, etapa, sucio })); } catch { /* sin almacenamiento */ }
    }
    const borrarSnapshot = () => { try { sessionStorage.removeItem(claveSnap()); } catch { /* nada */ } };

    // ===== Campos =====
    function cuerpo() {
        const c = aCent(P.precio), a = P.oferta ? aCent(P.precioAnt) : null;
        return { nombre: P.nombre.trim(), descripcion: P.descripcion.replace(/\r\n/g, '\n').trim(), marca: P.marca.trim(), modelo: P.modelo.trim(),
            caracteristicas: carsValidas(), categoria: P.categoria, subcategoria: P.subcategoria, condicion: P.condicion, disponibilidad: P.disponibilidad,
            precioCent: c, tipoPrecio: P.tipoPrecio, precioAntCent: c && a && a > c ? a : null, departamento: P.departamento, ciudad: P.ciudad.trim(), zona: P.zona.trim() };
    }
    function volcar() {
        for (const k of ['nombre', 'descripcion', 'marca', 'modelo', 'ciudad', 'zona', 'precio', 'precioAnt']) $('f-' + k).value = P[k];
        $('f-categoria').value = P.categoria; poblarSubs(); $('f-subcategoria').value = P.subcategoria;
        $('f-departamento').value = P.departamento; poblarCiudades();
        $('f-oferta').checked = P.oferta; $('bloqueOferta').hidden = !P.oferta;
        document.querySelectorAll('input[name=condicion]').forEach((r) => { r.checked = r.value === P.condicion; });
        document.querySelectorAll('input[name=disponibilidad]').forEach((r) => { r.checked = r.value === P.disponibilidad; });
        document.querySelectorAll('input[name=tipoPrecio]').forEach((r) => { r.checked = r.value === P.tipoPrecio; });
        renderCars(); renderFotos();
    }
    function poblarSelect(sel, items, vacio) {
        sel.replaceChildren(h('option', { value: '', text: vacio }), ...items.map(([v, t]) => h('option', { value: v, text: t })));
    }
    function poblarSubs() {
        const s = subsDe(P.categoria), sel = $('f-subcategoria');
        poblarSelect(sel, s.map((x) => [x.id, x.nombre]), P.categoria ? (s.length ? 'Selecciona una subcategoría' : 'Esta categoría no tiene subcategorías') : 'Primero elige una categoría');
        sel.disabled = !s.length; sel.value = s.some((x) => x.id === P.subcategoria) ? P.subcategoria : '';
        if (sel.value !== P.subcategoria) P.subcategoria = sel.value;
        $('subReq').hidden = !s.length;
    }
    function poblarCiudades() {
        const d = cat.departamentos.find((x) => x.nombre === P.departamento);
        $('listaCiudades').replaceChildren(...(d ? d.ciudades : []).map((c) => h('option', { value: c })));
    }
    function renderCars() {
        const cont = $('cars');
        cont.replaceChildren(...P.caracteristicas.map((c, i) => h('div', { class: 'pub-car' },
            h('input', { type: 'text', maxlength: '30', placeholder: 'Ej. Color', value: c.nombre, 'aria-label': 'Nombre de la característica', oninput: (e) => { c.nombre = e.target.value; cambio(); } }),
            h('input', { type: 'text', maxlength: '100', placeholder: 'Ej. Negro', value: c.valor, 'aria-label': 'Valor de la característica', oninput: (e) => { c.valor = e.target.value; cambio(); } }),
            h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar característica', onclick: () => { P.caracteristicas.splice(i, 1); renderCars(); cambio(); } }, ico('trash')))));
        const usadas = new Set(P.caracteristicas.map((c) => c.nombre.trim().toLowerCase()));
        const c = cat.categorias.find((x) => x.id === P.categoria);
        $('sugeridas').replaceChildren(...(c ? c.sugeridas : []).filter((s) => !usadas.has(s.toLowerCase())).map((s) => h('button', { type: 'button', onclick: () => agregarCar(s) }, '+ ' + s)));
        $('addCar').disabled = P.caracteristicas.length >= 12;
    }
    function agregarCar(nombre) {
        if (P.caracteristicas.length >= 12) return;
        P.caracteristicas.push({ nombre: nombre || '', valor: '' });
        renderCars(); cambio();
        const f = $('cars').querySelectorAll('.pub-car'); const ult = f[f.length - 1];
        if (ult) ult.querySelectorAll('input')[nombre ? 1 : 0].focus();
    }

    // ===== Fotografías =====
    async function asegurarId() { if (!P.id) await guardar(); }
    function validarArchivo(f) {
        const ext = (f.name.split('.').pop() || '').toLowerCase(), tipo = f.type || MIME[ext];
        if (!MIME[ext] || !Object.values(MIME).includes(tipo)) return 'Este formato de imagen no está permitido';
        if (f.size > conf.maxMb * 1048576) return 'La imagen supera el tamaño máximo permitido';
        return '';
    }
    const subirUna = async (f) => (await api(`/productos/${P.id}/fotos`, { method: 'POST', headers: { 'Content-Type': f.type || MIME[f.name.split('.').pop().toLowerCase()] }, body: f })).foto;
    function msgsFotos(lista) { $('msgsFotos').replaceChildren(...lista.map((t) => h('li', { text: t }))); }

    async function agregar(archivos) {
        const msgs = [], validos = [], cupo = conf.maxFotos - P.fotos.length - P.subiendo;
        for (const f of archivos) {
            const m = validarArchivo(f);
            if (m) msgs.push(`${f.name}: ${m}.`);
            else if (validos.length >= cupo) msgs.push(`${f.name}: máximo ${conf.maxFotos} fotografías por publicación.`);
            else validos.push(f);
        }
        msgsFotos(msgs);
        if (!validos.length) return;
        P.subiendo += validos.length; renderFotos();
        try {
            await asegurarId();
            for (const f of validos) {
                try { P.fotos.push(await subirUna(f)); } catch (e) { msgs.push(`${f.name}: ${e.error}`); }
                P.subiendo--; renderFotos(); msgsFotos(msgs);
            }
        } catch (e) { P.subiendo = 0; renderFotos(); msgsFotos([...msgs, e.error]); }
        sucio = true; mostrados.delete('fotos'); actualizar();
    }
    async function guardarOrden(anterior) {
        try { await api(`/productos/${P.id}/fotos/orden`, json('PUT', { orden: P.fotos.map((f) => f.id) })); sucio = true; }
        catch (e) { P.fotos = anterior; aviso(e.error, 'error'); }
        renderFotos(); actualizar();
    }
    function mover(i, j) { if (j < 0 || j >= P.fotos.length) return; const a = [...P.fotos]; [P.fotos[i], P.fotos[j]] = [P.fotos[j], P.fotos[i]]; renderFotos(); guardarOrden(a); }
    function hacerPrincipal(i) { const a = [...P.fotos]; P.fotos.unshift(P.fotos.splice(i, 1)[0]); renderFotos(); guardarOrden(a); }
    async function quitar(i) {
        try { await api(`/productos/${P.id}/fotos/${P.fotos[i].id}`, { method: 'DELETE' }); P.fotos.splice(i, 1); sucio = true; renderFotos(); actualizar(); }
        catch (e) { aviso(e.error, 'error'); }
    }
    let reemplazando = -1;
    async function reemplazar(file) {
        const i = reemplazando; reemplazando = -1;
        if (!file || i < 0) return;
        const m = validarArchivo(file);
        if (m) { msgsFotos([`${file.name}: ${m}.`]); return; }
        msgsFotos([]);
        const antigua = P.fotos[i], copia = [...P.fotos];
        try {
            const nueva = await subirUna(file);
            P.fotos[i] = nueva;
            await api(`/productos/${P.id}/fotos/${antigua.id}`, { method: 'DELETE' });
            await guardarOrden(copia.map((f) => (f === antigua ? nueva : f)));
        } catch (e) { aviso(e.error, 'error'); }
    }
    function verFoto(i) {
        modal({ titulo: i === 0 ? 'Imagen principal' : 'Fotografía ' + (i + 1), contenido: h('div', { class: 'pub-lb' }, h('img', { src: P.fotos[i].url, alt: 'Fotografía ampliada' })), botones: [{ txt: 'Cerrar', clase: 'btn-primary' }] });
    }
    function renderFotos() {
        const ul = $('fotos'), n = P.fotos.length;
        ul.replaceChildren(...P.fotos.map((f, i) => {
            const bt = (icono, etiqueta, fn, extra) => h('button', { type: 'button', class: extra || '', 'aria-label': etiqueta, title: etiqueta, onclick: fn }, ico(icono));
            const izq = bt('left', 'Mover a la izquierda', () => mover(i, i - 1)), der = bt('right', 'Mover a la derecha', () => mover(i, i + 1));
            izq.disabled = i === 0; der.disabled = i === n - 1;
            const star = bt('star', 'Hacer imagen principal', () => hacerPrincipal(i)); star.disabled = i === 0;
            return h('li', { class: 'pub-ph' + (i === 0 ? ' is-main' : '') }, h('img', { src: f.url, alt: `Fotografía ${i + 1} de tu producto`, loading: 'lazy' }),
                i === 0 ? h('span', { class: 'tag', text: 'IMAGEN PRINCIPAL' }) : null,
                h('div', { class: 'bar' }, bt('eye', 'Ver fotografía', () => verFoto(i)), star, izq, der,
                    bt('swap', 'Reemplazar fotografía', () => { reemplazando = i; $('archivoReemplazo').click(); }), bt('trash', 'Eliminar fotografía', () => quitar(i), 'del')));
        }), ...Array.from({ length: P.subiendo }, () => h('li', { class: 'pub-ph cargando', 'aria-label': 'Subiendo fotografía' })));
        $('fotosVacio').hidden = n > 0 || P.subiendo > 0;
    }

    // ===== Guardar / borradores =====
    async function guardar() {
        const r = P.id ? await api('/productos/' + P.id, json('PUT', cuerpo())) : await api('/productos', json('POST', cuerpo()));
        P.id = r.producto.id; sucio = false; guardarSnapshot();
        return r.producto;
    }
    async function guardarBorrador() {
        if (ocupado) return;
        const b = $('btnBorrador'); ocupado = true; b.classList.add('is-loading');
        try { await guardar(); aviso('Borrador guardado. Puedes retomarlo cuando quieras.', 'ok'); cargarBorradores(); }
        catch (e) { aviso(e.estado && e.estado < 500 ? e.error : 'No pudimos guardar el borrador. Inténtalo nuevamente.', 'error'); }
        finally { ocupado = false; b.classList.remove('is-loading'); }
    }
    function desdeServidor(p) {
        P = { ...nuevo(), id: p.id, fotos: p.fotos, nombre: p.nombre, descripcion: p.descripcion, marca: p.marca, modelo: p.modelo,
            caracteristicas: p.caracteristicas.map((c) => ({ ...c })), categoria: p.categoria, subcategoria: p.subcategoria, condicion: p.condicion,
            disponibilidad: p.disponibilidad, precio: deCent(p.precioCent), tipoPrecio: p.tipoPrecio, oferta: Boolean(p.precioAntCent), precioAnt: deCent(p.precioAntCent),
            departamento: p.departamento, ciudad: p.ciudad, zona: p.zona };
        sucio = false; volcar(); msgsFotos([]);
        let e = 1; while (e < 5 && completa(e)) e++;
        setEtapa(e);
    }
    async function confirmarDescarte() {
        if (!sucio) return true;
        const r = await modal({ titulo: 'Tienes cambios sin guardar', texto: 'Si continúas, perderás lo que no hayas guardado.', botones: [
            { txt: 'Seguir editando', val: false }, { txt: 'Descartar cambios', val: true, clase: 'btn-primary' }] });
        return r === true;
    }
    async function cargarBorradores() {
        try {
            const { productos } = await api('/productos/mios?estado=borrador');
            const caja = $('borradores');
            caja.hidden = !productos.length;
            caja.replaceChildren(h('b', { text: `Tus borradores (${productos.length})` }), ...productos.map((p) => h('div', { class: 'pub-draft' },
                p.fotos[0] ? h('img', { src: p.fotos[0].url, alt: '' }) : h('div', { class: 'ph' }),
                h('span', {}, p.nombre || 'Borrador sin nombre', h('small', { text: 'Editado ' + new Date(p.creadoEn.replace(' ', 'T') + 'Z').toLocaleDateString('es-BO') })),
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: async () => { if (p.id === P.id || await confirmarDescarte()) { desdeServidor((await api('/productos/' + p.id)).producto); } } }, 'Retomar'),
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'aria-label': 'Eliminar borrador', onclick: async () => {
                    const ok = await modal({ titulo: '¿Eliminar este borrador?', texto: 'Se borrarán también sus fotografías.', botones: [{ txt: 'Cancelar', val: false }, { txt: 'Eliminar', val: true, clase: 'btn-primary' }] });
                    if (!ok) return;
                    try { await api('/productos/' + p.id, { method: 'DELETE' }); if (p.id === P.id) { P = nuevo(); volcar(); setEtapa(1); } cargarBorradores(); } catch (e) { aviso(e.error, 'error'); }
                } }, ico('trash')))));
        } catch { /* sin borradores visibles */ }
    }

    // ===== Publicar =====
    async function publicar() {
        if (ocupado) return;
        for (let k = 1; k <= 4; k++) { const e = errs(k); if (Object.keys(e).length) { setEtapa(k); mostrarErrores(e); aviso('Completa los datos obligatorios antes de publicar.', 'error'); return; } }
        if (P.subiendo) { aviso('Espera a que terminen de subirse las fotografías.', 'error'); return; }
        ocupado = true; $('btnPub').classList.add('is-loading');
        try {
            await guardar();
            const r = await api(`/productos/${P.id}/publicar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
            publicado = r.producto; sucio = false; borrarSnapshot();
            mostrarExito();
        } catch (e) {
            aviso(e.estado && e.estado < 500 ? e.error : e.estado ? 'No pudimos publicar tu producto. Inténtalo nuevamente' : e.error, 'error');
        } finally { ocupado = false; $('btnPub').classList.remove('is-loading'); }
    }
    function mostrarExito() {
        $('estudio').hidden = true; $('pasos').hidden = true; $('pasoActual').hidden = true; $('borradores').hidden = true;
        $('tarjetaExito').replaceChildren(vistaPrevia({ ...publicado }, false));
        $('exito').hidden = false; $('tExito').focus(); scrollTo({ top: 0 });
        cargarBorradores();
    }
    function otro() {
        P = nuevo(); publicado = null; sucio = false; mostrados.clear(); msgsFotos([]);
        $('exito').hidden = true; $('estudio').hidden = false; $('pasos').hidden = false; $('pasoActual').hidden = false;
        volcar(); setEtapa(1); cargarBorradores();
    }

    // ===== Salida con cortina, fondo de red y foco de luz: igual que el resto de LIBREX =====
    const raiz = document.documentElement, foco = $('cursorSpotlight'), cortina = $('pageCurtain');
    function irA(url) {
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', innerWidth / 2 + 'px'); cortina.style.setProperty('--cy', innerHeight / 2 + 'px');
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
    addEventListener('pageshow', (e) => { if (e.persisted) { cortina.classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });
    addEventListener('mousemove', (e) => {
        NexoRed.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px'); foco.style.setProperty('--my', e.clientY + 'px'); foco.classList.add('is-active');
    }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); foco.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));

    // ===== Inicio =====
    function enlazar() {
        for (const k of ['nombre', 'descripcion', 'marca', 'modelo', 'ciudad', 'zona', 'precio', 'precioAnt']) {
            const el = $('f-' + k);
            el.addEventListener('input', () => { if (k === 'precio' || k === 'precioAnt') el.value = limpiarPrecio(el.value); P[k] = el.value; cambio(); });
            el.addEventListener('blur', () => { mostrados.add(k); pintarErrores(); });
        }
        $('f-categoria').addEventListener('change', (e) => { P.categoria = e.target.value; P.subcategoria = ''; poblarSubs(); mostrados.delete('categoria'); renderCars(); cambio(); });
        $('f-subcategoria').addEventListener('change', (e) => { P.subcategoria = e.target.value; cambio(); });
        $('f-departamento').addEventListener('change', (e) => { P.departamento = e.target.value; poblarCiudades(); cambio(); });
        $('f-oferta').addEventListener('change', (e) => { P.oferta = e.target.checked; $('bloqueOferta').hidden = !P.oferta; cambio(); });
        document.querySelectorAll('input[name=disponibilidad]').forEach((r) => r.addEventListener('change', () => { P.disponibilidad = r.value; cambio(); }));
        document.querySelectorAll('input[name=tipoPrecio]').forEach((r) => r.addEventListener('change', () => { P.tipoPrecio = r.value; cambio(); }));
        $('condiciones').addEventListener('change', (e) => { P.condicion = e.target.value; cambio(); });
        $('addCar').addEventListener('click', () => agregarCar(''));

        const zona = $('zona');
        $('selFotos').addEventListener('click', (e) => { e.stopPropagation(); $('archivo').click(); });
        zona.addEventListener('click', () => $('archivo').click());
        zona.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('archivo').click(); } });
        $('archivo').addEventListener('change', (e) => { agregar([...e.target.files]); e.target.value = ''; });
        $('archivoReemplazo').addEventListener('change', (e) => { reemplazar(e.target.files[0]); e.target.value = ''; });
        ['dragenter', 'dragover'].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.add('is-drag'); }));
        ['dragleave', 'drop'].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.remove('is-drag'); }));
        zona.addEventListener('drop', (e) => agregar([...e.dataTransfer.files]));

        $('btnAnt').addEventListener('click', () => setEtapa(etapa - 1));
        $('btnSig').addEventListener('click', () => ir(etapa + 1));
        $('btnBorrador').addEventListener('click', guardarBorrador);
        $('btnPub').addEventListener('click', publicar);
        $('verPub').addEventListener('click', () => modal({ ancha: true, contenido: vistaPrevia(publicado, true), botones: [{ txt: 'Cerrar', clase: 'btn-primary' }] }));
        $('otro').addEventListener('click', otro);
        $('irMercado').addEventListener('click', () => irA(CFG.mercado));
        $('volver').addEventListener('click', async (e) => {
            e.preventDefault();
            if (!sucio) { irA(CFG.inicio); return; }
            const r = await modal({ titulo: 'Tienes cambios sin guardar', texto: '¿Quieres guardarlos como borrador antes de salir?', botones: [
                { txt: 'Seguir editando', val: 'seguir' }, { txt: 'Salir sin guardar', val: 'salir' }, { txt: 'Guardar y salir', val: 'guardar', clase: 'btn-primary' }] });
            if (r === 'guardar') { try { await guardar(); } catch (er) { aviso(er.error, 'error'); return; } }
            if (r === 'guardar' || r === 'salir') { sucio = false; irA(CFG.inicio); }
        });
        addEventListener('beforeunload', (e) => { if (sucio) { e.preventDefault(); e.returnValue = ''; } });
    }

    async function iniciar() {
        poblarSelect($('f-categoria'), cat.categorias.map((c) => [c.id, c.nombre]), 'Selecciona una categoría');
        poblarSelect($('f-departamento'), cat.departamentos.map((d) => [d.nombre, d.nombre]), 'Selecciona un departamento');
        $('condiciones').replaceChildren(...CONDICIONES.map(([v, t, d]) => h('label', { class: 'pub-cond' },
            h('input', { type: 'radio', name: 'condicion', value: v }), h('div', {}, h('strong', { text: t }), h('small', { text: d })))));
        $('reglasFotos').textContent = `JPG, PNG o WEBP · hasta ${conf.maxMb} MB cada una · máximo ${conf.maxFotos} fotografías`;
        enlazar();

        // Retomar: ?borrador=ID, o el progreso de esta pestaña
        const idUrl = Number(new URLSearchParams(location.search).get('borrador'));
        let snap = null;
        try { snap = JSON.parse(sessionStorage.getItem(claveSnap()) || 'null'); } catch { /* ignorar */ }
        $('pub').hidden = false;
        if (idUrl) { try { desdeServidor((await api('/productos/' + idUrl)).producto); } catch { volcar(); setEtapa(1); } }
        else if (snap && snap.P) {
            P = { ...nuevo(), ...snap.P };
            if (P.id) { try { P.fotos = (await api('/productos/' + P.id)).producto.fotos; } catch { P.id = null; } }
            sucio = Boolean(snap.sucio); volcar(); setEtapa(Math.min(5, Math.max(1, snap.etapa || 1)));
        } else { volcar(); setEtapa(1); }
        cargarBorradores();
    }
    iniciar();
})();

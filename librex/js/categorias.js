/* LIBREX — Categorías: explorador del catálogo.
   Rutas (sin recargar la página): #/  →  #/c/<categoria>  →  #/c/<categoria>/<subcategoria> */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vincula el resto del proyecto) =====
    const CONFIG = {
        api: '/api',               // rutas del servidor (server/server.js); solo se usa con local: false
        local: true,               // modo local: catálogo de js/catalogo.js y publicaciones de Mercado, sin servidor
        login: 'auth.html',        // a dónde volver si no hay sesión
        inicio: 'inicio.html',     // botón "Inicio"
        sesionKey: 'librex_sesion',// misma clave que guarda js/auth.js
        porPagina: 24,             // productos por carga
        producto: 'mercado.html#producto-',   // cada ficha abre el detalle del producto en Mercado
        mercado: null              // p. ej. 'mercado.html?categoria=' → botón "Ver en Mercado" con la categoría aplicada (Mercado aún no lo lee)
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    if (CONFIG.local) {
        let sesion = null;
        try { sesion = localStorage.getItem(CONFIG.sesionKey); } catch { /* sin almacenamiento */ }
        if (!sesion) { location.replace(CONFIG.login); return; }
    }

    const $ = (id) => document.getElementById(id);
    const vista = $('vista'), escenario = $('stage'), foco = $('cursorSpotlight');
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const plural = (n, uno, varios) => (n === 1 ? uno : varios);

    // ===== Iconografía por categoría (SVG propio, sin imágenes externas) =====
    const ICONOS = {
        'tecnologia': '<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx=".7"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
        'celulares-y-tablets': '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.5h3M10.5 5.5h3"/>',
        'computadoras-y-accesorios': '<rect x="4.5" y="5" width="15" height="10.5" rx="1.6"/><path d="M2.5 18.5h19l-1.6-3H4.1z"/>',
        'ropa-y-accesorios': '<path d="M8.5 3.5 3 6.5l2 4 2.5-1V20.5h9V9.5l2.5 1 2-4-5.5-3c-.6 1.5-1.8 2.3-3.5 2.3S9.1 5 8.5 3.5z"/>',
        'hogar-y-muebles': '<path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M3 12.5a2 2 0 0 1 4 0V14h10v-1.5a2 2 0 0 1 4 0V17H3z"/><path d="M5 17v2M19 17v2"/>',
        'electrodomesticos': '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><circle cx="12" cy="13.5" r="4.2"/><path d="M7.5 6h.01M10.5 6h3"/>',
        'deportes': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/><path d="M5.6 5.6c3.2 3 3.2 10.8 0 12.8M18.4 5.6c-3.2 3-3.2 10.8 0 12.8"/>',
        'juguetes-y-entretenimiento': '<path d="M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.7 3.3a2.4 2.4 0 0 1-4.2 1l-1.7-2.2H9.2l-1.7 2.2a2.4 2.4 0 0 1-4.2-1l-.7-3.3A4.5 4.5 0 0 1 7 8z"/><path d="M8 10.6v3M6.5 12.1h3M15.5 11.2h.01M17.5 13h.01"/>',
        'vehiculos-y-accesorios': '<path d="M4 17v-5l1.9-4.6A2 2 0 0 1 7.8 6h8.4a2 2 0 0 1 1.9 1.4L20 12v5z"/><path d="M4 12h16"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/>',
        'herramientas-y-materiales': '<path d="M13 4.5 19.5 11l-2.2 2.2-6.5-6.5z"/><path d="M12 8.2 4 16.2a1.7 1.7 0 0 0 2.4 2.4l8-8"/>',
        'libros-y-educacion': '<path d="M12 6.5C10.2 5 7.6 4.5 4.5 4.5v13c3.1 0 5.7.5 7.5 2 1.8-1.5 4.4-2 7.5-2v-13c-3.1 0-5.7.5-7.5 2z"/><path d="M12 6.5v13"/>',
        'otros-productos': '<path d="M12 3 20.5 7.5v9L12 21 3.5 16.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'
    };
    const svg = (interior, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${interior}</svg>`;
    const icono = (slug) => svg(ICONOS[slug] || ICONOS['otros-productos']);
    const I_FLECHA = svg('<path d="M5 12h14M13 6l6 6-6 6"/>');
    const I_LUPA = svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>');
    const I_ALERTA = svg('<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.6h.01"/>');
    const I_VACIO = svg('<path d="M12 3 20.5 7.5v9L12 21 3.5 16.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5"/><path d="M9 15.5h6" opacity=".6"/>');

    // ===== Datos =====
    let datos = null;     // { categorias:[{..., tono, subcategorias:[]}], total }
    let secuencia = 0;    // descarta respuestas de pantallas que ya no están visibles
    let primera = true;

    // ===== Modo local: mismas respuestas que el servidor, calculadas en el navegador =====
    // Categorías: js/catalogo.js. Publicaciones: catálogo de Mercado (de ejemplo + las que se publican en Publicar). Solo cuentan las disponibles.
    const SLUG_MERCADO = { tecnologia: 'tecnologia', celulares: 'celulares-y-tablets', computadoras: 'computadoras-y-accesorios', ropa: 'ropa-y-accesorios', hogar: 'hogar-y-muebles',
        electrodomesticos: 'electrodomesticos', deportes: 'deportes', juguetes: 'juguetes-y-entretenimiento', vehiculos: 'vehiculos-y-accesorios',
        herramientas: 'herramientas-y-materiales', libros: 'libros-y-educacion', otros: 'otros-productos' };
    const VACIAS = new Set(['de', 'del', 'con', 'para', 'las', 'los', 'una', 'por', 'sin']);
    // Si la publicación no trae subcategoría, se deduce del título con las palabras relacionadas del catálogo
    function inferirSub(cat, titulo) {
        const tokens = norm(titulo).split(/[^a-z0-9ñ]+/).filter(Boolean);
        const coincide = (w) => w.length > 2 && !VACIAS.has(w) && tokens.some((t) => t === w || t === w + 's' || t + 's' === w);
        let mejor = null, max = 0;
        for (const s of cat.subs) {
            const puntos = new Set(norm(s.palabras).split(/\s+/).filter(coincide)).size + norm(s.nombre).split(/[^a-z0-9ñ]+/).filter(coincide).length * 2;
            if (puntos > max) { max = puntos; mejor = s; }
        }
        return mejor;
    }
    function publicacionesLocales() {
        const catalogo = window.CATALOGO_LIBREX || [], salida = [];
        for (const p of window.MERCADO_DEMO || []) {
            if (p.disponible === false) continue;
            const cat = catalogo.find((c) => c.slug === (SLUG_MERCADO[p.categoria] || p.categoria)); if (!cat) continue;
            const sub = cat.subs.find((s) => s.slug === p.subcategoria) || inferirSub(cat, p.nombre);
            salida.push({ id: p.id, titulo: p.nombre, precio: Number(p.precio), moneda: 'Bs', creado_en: new Date(p.fecha).toISOString().slice(0, 19).replace('T', ' '), vendedor: p.vendedor,
                categoria: { slug: cat.slug, nombre: cat.nombre }, subcategoria: sub ? { slug: sub.slug, nombre: sub.nombre } : null });
        }
        return salida;
    }
    async function apiLocal(ruta) {
        const [camino, consulta] = ruta.split('?'), q = new URLSearchParams(consulta || ''), catalogo = window.CATALOGO_LIBREX || [], pubs = publicacionesLocales();
        if (camino === '/categorias') {
            const categorias = catalogo.map((c) => ({ slug: c.slug, nombre: c.nombre, descripcion: c.descripcion, palabras: c.palabras,
                total: pubs.filter((p) => p.categoria.slug === c.slug).length,
                subcategorias: c.subs.map((s) => ({ slug: s.slug, nombre: s.nombre, palabras: s.palabras, total: pubs.filter((p) => p.categoria.slug === c.slug && p.subcategoria && p.subcategoria.slug === s.slug).length })) }));
            return { ok: true, estado: 200, datos: { categorias, total: pubs.length } };
        }
        if (camino === '/publicaciones') {
            const cat = catalogo.find((c) => c.slug === q.get('categoria'));
            if (!cat) return { ok: false, estado: 404, datos: {} };
            const sub = q.get('sub') ? cat.subs.find((s) => s.slug === q.get('sub')) : null;
            if (q.get('sub') && !sub) return { ok: false, estado: 404, datos: {} };
            const min = q.get('min') !== null && q.get('min') !== '' ? Number(q.get('min')) : NaN, max = q.get('max') !== null && q.get('max') !== '' ? Number(q.get('max')) : NaN;
            let lista = pubs.filter((p) => (sub ? p.subcategoria && p.subcategoria.slug === sub.slug && p.categoria.slug === cat.slug : p.categoria.slug === cat.slug)
                && !(Number.isFinite(min) && p.precio < min) && !(Number.isFinite(max) && p.precio > max));
            const orden = { recientes: (a, b) => b.creado_en.localeCompare(a.creado_en), antiguos: (a, b) => a.creado_en.localeCompare(b.creado_en),
                precio_asc: (a, b) => a.precio - b.precio, precio_desc: (a, b) => b.precio - a.precio };
            lista = lista.sort(orden[q.get('orden')] || orden.recientes);
            const limite = Math.min(48, Math.max(1, parseInt(q.get('limite'), 10) || 24)), pagina = Math.max(1, parseInt(q.get('pagina'), 10) || 1);
            return { ok: true, estado: 200, datos: { total: lista.length, pagina, limite, items: lista.slice((pagina - 1) * limite, pagina * limite) } };
        }
        return { ok: false, estado: 404, datos: {} };
    }

    async function api(ruta) {
        if (CONFIG.local) return apiLocal(ruta);
        try {
            const r = await fetch(CONFIG.api + ruta, { credentials: 'same-origin' });
            if (r.status === 401) { location.replace(CONFIG.login); return { sesion: false }; }
            return { ok: r.ok, estado: r.status, datos: await r.json().catch(() => ({})) };
        } catch { return { ok: false, estado: 0, datos: {} }; }
    }

    async function cargarArbol() {
        const r = await api('/categorias');
        if (r.sesion === false) return false;
        if (!r.ok || !Array.isArray(r.datos.categorias)) return false;
        r.datos.categorias.forEach((c, i) => { c.tono = (i % 6) + 1; });
        datos = r.datos;
        return true;
    }

    // ===== Utilidades de pantalla =====
    const estado = (icon, titulo, texto, extra = '', clase = '') =>
        `<div class="estado ${clase}" role="status">${icon}<h3>${esc(titulo)}</h3><p>${esc(texto)}</p>${extra}</div>`;
    const esqueletos = (n, clase = '') => Array.from({ length: n }, () => `<div class="esqueleto ${clase}"></div>`).join('');

    function pintar(html, titulo) {
        vista.innerHTML = `<div class="vista-in">${html}</div>`;
        document.title = (titulo ? titulo + ' — ' : '') + 'Categorías — LIBREX';
        escenario.scrollTo({ top: 0, behavior: 'instant' });
        if (!primera) vista.focus({ preventScroll: true });
        primera = false;
    }

    function pintarError() {
        pintar(estado(I_ALERTA, 'Algo salió mal', 'No pudimos cargar las categorías. Inténtalo nuevamente.',
            '<button type="button" class="btn-linea" data-reintentar>Reintentar</button>', 'error'));
    }

    const fecha = (s) => {
        const seg = (Date.now() - new Date(String(s).replace(' ', 'T') + 'Z').getTime()) / 1000;
        const f = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
        if (!(seg >= 0)) return '';
        if (seg < 3600) return f.format(-Math.max(1, Math.round(seg / 60)), 'minute');
        if (seg < 86400) return f.format(-Math.round(seg / 3600), 'hour');
        if (seg < 2592000) return f.format(-Math.round(seg / 86400), 'day');
        if (seg < 31536000) return f.format(-Math.round(seg / 2592000), 'month');
        return f.format(-Math.round(seg / 31536000), 'year');
    };

    // ===== Vista 1: explorador =====
    function ilustracionHero() {
        const C = 130, nodos = (n, r, colores) => Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            return `<circle cx="${(C + r * Math.cos(a)).toFixed(1)}" cy="${(100 + r * Math.sin(a)).toFixed(1)}" r="${i % 3 === 0 ? 3 : 2}" fill="${colores[i % colores.length]}"/>`;
        }).join('');
        const poligono = (n, r) => Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            return `${(C + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        return `<svg viewBox="0 0 260 200" fill="none" aria-hidden="true">
            <defs><radialGradient id="heroG"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#80F3FF" stop-opacity=".9"/><stop offset="1" stop-color="#00E5FF" stop-opacity="0"/></radialGradient></defs>
            <circle cx="${C}" cy="100" r="96" stroke="#00E5FF" stroke-opacity=".16"/><circle cx="${C}" cy="100" r="68" stroke="#0066FF" stroke-opacity=".35"/><circle cx="${C}" cy="100" r="38" stroke="#00E5FF" stroke-opacity=".3"/>
            <g class="orb-spin-a">${nodos(12, 96, ['#00E5FF', '#80F3FF', '#0066FF'])}</g>
            <g class="orb-spin-b"><polygon points="${poligono(8, 68)}" stroke="#00E5FF" stroke-opacity=".22"/>${nodos(8, 68, ['#fff', '#00E5FF'])}</g>
            <g class="orb-spin-c"><polygon points="${poligono(4, 38)}" stroke="#80F3FF" stroke-opacity=".4"/>${nodos(4, 38, ['#80F3FF', '#fff'])}</g>
            <circle cx="${C}" cy="100" r="16" fill="url(#heroG)"/><circle cx="${C}" cy="100" r="3" fill="#fff"/></svg>`;
    }

    function rapidos() {
        const todas = [];
        datos.categorias.forEach((c) => c.subcategorias.forEach((s) => todas.push({ c, s })));
        const reales = todas.filter((x) => x.s.total > 0).sort((a, b) => b.s.total - a.s.total).slice(0, 6);
        if (reales.length) return reales.map((x) => ({ href: `#/c/${x.c.slug}/${x.s.slug}`, nombre: x.s.nombre, slug: x.c.slug, total: x.s.total }));
        // Sin publicaciones todavía no hay popularidad que mostrar: orden neutral de accesos
        return [['celulares-y-tablets', 'celulares'], ['computadoras-y-accesorios', 'laptops'], ['ropa-y-accesorios', null],
                ['hogar-y-muebles', 'muebles'], ['electrodomesticos', null], ['juguetes-y-entretenimiento', 'videojuegos']]
            .map(([cs, ss]) => {
                const c = datos.categorias.find((x) => x.slug === cs);
                const s = c && ss ? c.subcategorias.find((x) => x.slug === ss) : null;
                if (!c || (ss && !s)) return null;
                return { href: `#/c/${cs}${s ? '/' + ss : ''}`, nombre: s ? s.nombre : c.nombre, slug: cs, total: null };
            }).filter(Boolean);
    }

    const tarjetaCat = (c, i) => `
        <a class="cat-card" data-tone="${c.tono}" href="#/c/${c.slug}" aria-label="${esc(c.nombre)}: ${c.total} ${plural(c.total, 'publicación', 'publicaciones')}">
            <div class="card-top"><span class="orbe">${icono(c.slug)}</span><span class="indice">${String(i + 1).padStart(2, '0')}</span></div>
            <h3>${esc(c.nombre)}</h3>
            <p>${esc(c.descripcion)}</p>
            <div class="card-pie">
                <span class="contador ${c.total ? '' : 'vacio'}"><b>${c.total}</b>${plural(c.total, 'publicación', 'publicaciones')}</span>
                <span class="flecha">${I_FLECHA}</span>
            </div>
        </a>`;

    function vistaExplorador() {
        if (!datos.categorias.length) {
            return pintar(estado(I_VACIO, 'Categorías todavía sin registrar', 'Todavía no hay categorías registradas en LIBREX.'));
        }
        const nSubs = datos.categorias.reduce((n, c) => n + c.subcategorias.length, 0);
        const rap = rapidos();
        pintar(`
            <section class="hero">
                <div>
                    <span class="eyebrow">UNIVERSO LIBREX</span>
                    <h1>Explora nuestras <em>categorías</em></h1>
                    <p>Miles de posibilidades en un solo lugar. Encuentra exactamente lo que buscas explorando nuestro catálogo.</p>
                    <div class="hero-stats">
                        <span><b>${datos.categorias.length}</b>categorías</span>
                        <span><b>${nSubs}</b>subcategorías</span>
                        <span><b>${datos.total}</b>${plural(datos.total, 'publicación activa', 'publicaciones activas')}</span>
                    </div>
                </div>
                <div class="hero-art">${ilustracionHero()}</div>
            </section>

            ${rap.length ? `<section class="rapido" aria-labelledby="rapidoT">
                <h2 class="sec-label" id="rapidoT">Explora rápidamente</h2>
                <div class="rapido-lista">${rap.map((r) => `<a class="chip" href="${r.href}">${icono(r.slug)}<span>${esc(r.nombre)}</span>${r.total ? `<small>${r.total}</small>` : ''}</a>`).join('')}</div>
            </section>` : ''}

            <section class="explorador" aria-labelledby="expT">
                <div class="exp-head">
                    <div>
                        <h2 id="expT">¿Qué estás buscando?</h2>
                        <p>Selecciona una categoría para descubrir todo lo que puedes encontrar.</p>
                    </div>
                    <div class="buscador" id="buscador" role="search">
                        ${I_LUPA}
                        <input id="buscarCat" type="search" placeholder="Buscar una categoría..." autocomplete="off" spellcheck="false" aria-label="Buscar una categoría" maxlength="60">
                        <button type="button" class="buscador-x" id="buscarX" aria-label="Borrar búsqueda">×</button>
                    </div>
                </div>
                <div id="zonaCats" aria-live="polite"></div>
            </section>`);

        const entrada = $('buscarCat'), zona = $('zonaCats'), caja = $('buscador');
        const todas = () => { zona.innerHTML = `<div class="rejilla">${datos.categorias.map(tarjetaCat).join('')}</div>`; };
        todas();

        function actualizar() {
            const q = entrada.value;
            caja.classList.toggle('tiene-texto', q.length > 0);
            if (norm(q).length < 2) return todas();
            zona.innerHTML = resultadosBusqueda(q);
        }
        entrada.addEventListener('input', actualizar);
        entrada.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { entrada.value = ''; actualizar(); }
            if (e.key === 'Enter') {
                const a = zona.querySelector('.res-subs .coincide, .res-cab a');
                if (a) location.hash = a.getAttribute('href');
            }
        });
        $('buscarX').addEventListener('click', () => { entrada.value = ''; actualizar(); entrada.focus(); });
        zona.addEventListener('click', (e) => {
            if (e.target.closest('[data-limpiar]')) { entrada.value = ''; actualizar(); entrada.focus(); }
        });
    }

    // ===== Buscador de categorías (nombre, subcategoría y palabras relacionadas) =====
    const raiz = (t) => (t.length > 4 ? t.replace(/(es|s)$/, '') : t);

    function resaltar(texto, toks) {
        let n = '', mapa = [];
        for (let i = 0; i < texto.length; i++) {
            const d = texto[i].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
            for (const ch of d) { n += ch; mapa.push(i); }
        }
        const marca = new Array(texto.length).fill(false);
        toks.forEach((t) => { let p = n.indexOf(t); while (p > -1) { for (let k = p; k < p + t.length; k++) marca[mapa[k]] = true; p = n.indexOf(t, p + 1); } });
        let out = '', dentro = false;
        for (let i = 0; i < texto.length; i++) {
            if (marca[i] && !dentro) { out += '<mark>'; dentro = true; }
            if (!marca[i] && dentro) { out += '</mark>'; dentro = false; }
            out += esc(texto[i]);
        }
        return out + (dentro ? '</mark>' : '');
    }

    function resultadosBusqueda(q) {
        const toks = norm(q).split(/\s+/).filter(Boolean).map(raiz);
        const grupos = [];
        datos.categorias.forEach((c, orden) => {
            const nombreC = norm(c.nombre), textoC = norm(c.nombre + ' ' + c.palabras);
            const catOk = toks.every((t) => textoC.includes(t));
            let puntos = catOk ? (toks.every((t) => nombreC.includes(t)) ? 3 : 1) : 0;
            const subs = [];
            c.subcategorias.forEach((s) => {
                if (!toks.every((t) => norm(s.nombre + ' ' + s.palabras).includes(t))) return;
                subs.push(s);
                puntos = Math.max(puntos, toks.every((t) => norm(s.nombre).includes(t)) ? 4 : 2);
            });
            if (catOk || subs.length) grupos.push({ c, catOk, subs, puntos, orden });
        });
        if (!grupos.length) {
            return estado(I_LUPA, 'Sin coincidencias', 'No encontramos categorías relacionadas con tu búsqueda.',
                '<button type="button" class="btn-linea" data-limpiar>Ver todas las categorías</button>');
        }
        grupos.sort((a, b) => b.puntos - a.puntos || a.orden - b.orden);
        const total = grupos.reduce((n, g) => n + (g.subs.length || 1), 0);
        return `<p class="sec-label" role="status">${total} ${plural(total, 'coincidencia', 'coincidencias')}</p><div class="resultados">${grupos.map(({ c, subs }) => {
            const lista = subs.length ? subs : c.subcategorias;
            return `<article class="res-grupo" data-tone="${c.tono}">
                <div class="res-cab"><span class="orbe">${icono(c.slug)}</span><a href="#/c/${c.slug}">${resaltar(c.nombre, toks)}</a>
                    <small>${c.total} ${plural(c.total, 'publicación', 'publicaciones')}</small></div>
                <div class="res-subs">${lista.map((s) => `<a class="chip ${subs.length ? 'coincide' : ''}" href="#/c/${c.slug}/${s.slug}"><span>${resaltar(s.nombre, toks)}</span><small>${s.total}</small></a>`).join('')}</div>
            </article>`;
        }).join('')}</div>`;
    }

    // ===== Vista 2 y 3: categoría y subcategoría =====
    function vistaCategoria(c, sub) {
        const total = sub ? sub.total : c.total;
        const migas = `<nav class="migas" aria-label="Ubicación">
            <a href="#/">Categorías</a><span class="sep">›</span>
            ${sub ? `<a href="#/c/${c.slug}">${esc(c.nombre)}</a><span class="sep">›</span><span aria-current="page">${esc(sub.nombre)}</span>`
                  : `<span aria-current="page">${esc(c.nombre)}</span>`}
        </nav>`;
        const verMercado = CONFIG.mercado
            ? `<a class="btn-linea" href="${esc(CONFIG.mercado + encodeURIComponent(c.slug) + (sub ? '&sub=' + encodeURIComponent(sub.slug) : ''))}">Ver en Mercado ${I_FLECHA.replace('<svg', '<svg width="14" height="14"')}</a>` : '';
        const cabecera = `<section class="detalle" data-tone="${c.tono}">
            <span class="orbe">${icono(c.slug)}</span>
            <div class="detalle-txt">
                <h1>${esc(sub ? sub.nombre : c.nombre)}</h1>
                <p>${esc(sub ? 'Subcategoría de ' + c.nombre + '.' : c.descripcion)}</p>
                ${verMercado}
            </div>
            <div class="detalle-num"><b>${total}</b>${plural(total, 'publicación', 'publicaciones')}</div>
        </section>`;

        const subs = c.subcategorias;
        const bloqueSubs = sub
            ? `<div class="hermanas" data-tone="${c.tono}" aria-label="Otras subcategorías de ${esc(c.nombre)}">
                <a class="chip" href="#/c/${c.slug}">Todo ${esc(c.nombre)}<small>${c.total}</small></a>
                ${subs.map((s) => `<a class="chip ${s.slug === sub.slug ? 'coincide' : ''}" ${s.slug === sub.slug ? 'aria-current="page"' : ''} href="#/c/${c.slug}/${s.slug}"><span>${esc(s.nombre)}</span><small>${s.total}</small></a>`).join('')}</div>`
            : `<section class="bloque" data-tone="${c.tono}" aria-labelledby="subT">
                <div class="bloque-titulo"><h2 id="subT">Subcategorías</h2><span>${subs.length} disponibles</span></div>
                <div class="subrejilla">${subs.map((s) => `<a class="sub-card" href="#/c/${c.slug}/${s.slug}"><span class="punto"></span><strong>${esc(s.nombre)}</strong><small>${s.total}</small></a>`).join('')}</div>
            </section>`;

        pintar(`${migas}${cabecera}${bloqueSubs}
            <section class="bloque" data-tone="${c.tono}" aria-labelledby="prodT">
                <div class="bloque-titulo"><h2 id="prodT">${sub ? 'Productos en ' + esc(sub.nombre) : 'Todos los productos de ' + esc(c.nombre)}</h2></div>
                <div id="productos"></div>
            </section>`, sub ? `${sub.nombre} · ${c.nombre}` : c.nombre);
        montarProductos($('productos'), c, sub);
    }

    function vistaNoDisponible(texto) {
        pintar(estado(I_ALERTA, 'No disponible', texto,
            '<a class="btn-linea" href="#/">Volver a categorías</a>', 'error'), 'No disponible');
    }

    // ===== Productos de una categoría / subcategoría (publicaciones reales) =====
    function montarProductos(el, cat, sub) {
        const est = { orden: 'recientes', min: '', max: '', pagina: 1, items: [], total: 0, carga: 0 };
        el.innerHTML = `
            <div class="barra">
                <label class="campo">Ordenar por
                    <select id="fOrden"><option value="recientes">Más recientes</option><option value="antiguos">Más antiguos</option>
                        <option value="precio_asc">Precio: menor a mayor</option><option value="precio_desc">Precio: mayor a menor</option></select></label>
                <label class="campo">Precio mínimo<input id="fMin" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label>
                <label class="campo">Precio máximo<input id="fMax" type="number" min="0" step="any" inputmode="decimal" placeholder="Sin límite"></label>
                <button type="button" class="limpiar" id="fLimpiar" hidden>Limpiar filtros</button>
                <span class="total" id="fTotal" role="status"></span>
            </div>
            <div id="prodLista"></div><div id="prodMas"></div>`;
        const lista = $('prodLista'), mas = $('prodMas'), total = $('fTotal'), limpiar = $('fLimpiar');
        const filtrado = () => est.min !== '' || est.max !== '';

        const ficha = (p) => {
            const etiqueta = CONFIG.producto ? 'a' : 'article';
            const href = CONFIG.producto ? ` href="${esc(CONFIG.producto + p.id)}"` : '';
            const ruta = sub ? '' : `<span class="ruta">${esc(p.subcategoria ? p.subcategoria.nombre : p.categoria.nombre)}</span>`;
            const precio = Number(p.precio).toLocaleString('es', { maximumFractionDigits: 2 });
            return `<${etiqueta} class="ficha"${href}>${ruta}<h3>${esc(p.titulo)}</h3>
                <span class="precio">${precio}<small>${esc(p.moneda)}</small></span>
                <span class="meta"><span>@${esc(p.vendedor)}</span><span>${esc(fecha(p.creado_en))}</span></span></${etiqueta}>`;
        };

        function dibujar() {
            limpiar.hidden = !filtrado();
            total.innerHTML = `<b>${est.total}</b> ${plural(est.total, 'resultado', 'resultados')}`;
            if (!est.items.length) {
                lista.innerHTML = filtrado()
                    ? estado(I_LUPA, 'Sin resultados', 'Ningún producto coincide con los filtros elegidos.', '<button type="button" class="btn-linea" data-limpiar-f>Limpiar filtros</button>')
                    : estado(I_VACIO, sub ? 'Subcategoría sin publicaciones' : 'Categoría sin publicaciones',
                        sub ? 'Todavía no hay productos en esta subcategoría.' : 'Todavía no hay productos en esta categoría.');
                mas.innerHTML = '';
                return;
            }
            lista.innerHTML = `<div class="productos">${est.items.map(ficha).join('')}</div>`;
            mas.innerHTML = est.items.length < est.total ? '<button type="button" class="mas" data-mas>Cargar más</button>' : '';
        }

        async function cargar(reiniciar) {
            const n = ++est.carga;
            if (reiniciar) { est.pagina = 1; lista.innerHTML = `<div class="productos">${esqueletos(6, 'corto')}</div>`; mas.innerHTML = ''; }
            else { const b = mas.querySelector('button'); if (b) { b.disabled = true; b.textContent = 'Cargando…'; } }
            const q = new URLSearchParams({ categoria: cat.slug, orden: est.orden, pagina: est.pagina, limite: CONFIG.porPagina });
            if (sub) q.set('sub', sub.slug);
            if (est.min !== '') q.set('min', est.min);
            if (est.max !== '') q.set('max', est.max);
            const r = await api('/publicaciones?' + q);
            if (n !== est.carga || !el.isConnected) return;       // llegó tarde: ya hay otra consulta o se cambió de pantalla
            if (r.sesion === false) return;
            if (!r.ok) {
                const gone = r.estado === 404;
                lista.innerHTML = estado(I_ALERTA, gone ? 'No disponible' : 'Error de conexión',
                    gone ? 'Esta categoría ya no está disponible.' : 'No pudimos cargar los productos. Inténtalo nuevamente.',
                    gone ? '' : '<button type="button" class="btn-linea" data-reintentar-p>Reintentar</button>', 'error');
                mas.innerHTML = '';
                return;
            }
            est.items = reiniciar ? r.datos.items : est.items.concat(r.datos.items);
            est.total = r.datos.total;
            dibujar();
        }

        let espera;
        const cambiaFiltro = () => { clearTimeout(espera); espera = setTimeout(() => { est.min = $('fMin').value; est.max = $('fMax').value; cargar(true); }, 400); };
        $('fOrden').addEventListener('change', (e) => { est.orden = e.target.value; cargar(true); });
        $('fMin').addEventListener('input', cambiaFiltro);
        $('fMax').addEventListener('input', cambiaFiltro);
        const reiniciarFiltros = () => { $('fMin').value = ''; $('fMax').value = ''; est.min = est.max = ''; cargar(true); };
        limpiar.addEventListener('click', reiniciarFiltros);
        el.addEventListener('click', (e) => {
            if (e.target.closest('[data-limpiar-f]')) reiniciarFiltros();
            if (e.target.closest('[data-reintentar-p]')) cargar(true);
            if (e.target.closest('[data-mas]')) { est.pagina++; cargar(false); }
        });
        cargar(true);
    }

    // ===== Enrutado =====
    function rutaActual() {
        const m = location.hash.match(/^#\/c\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/);
        return m ? { cat: m[1], sub: m[2] || null } : { cat: null, sub: null };
    }

    async function mostrar() {
        const n = ++secuencia;
        if (!datos) {
            pintar(`<p class="sec-label" role="status">Cargando categorías…</p><div class="rejilla">${esqueletos(8)}</div>`);
            const ok = await cargarArbol();
            if (n !== secuencia) return;
            if (!ok) return pintarError();
        }
        const { cat, sub } = rutaActual();
        if (!cat) return vistaExplorador();
        const c = datos.categorias.find((x) => x.slug === cat);
        if (!c) return vistaNoDisponible('Esta categoría no está disponible.');
        const s = sub ? c.subcategorias.find((x) => x.slug === sub) : null;
        if (sub && !s) return vistaNoDisponible('Esta subcategoría no está disponible.');
        vistaCategoria(c, s);
    }

    // Los contadores deben ser frescos: al volver al explorador se vuelve a pedir el árbol
    let ultimaCarga = Date.now();
    async function refrescarSiHaceFalta() {
        if (Date.now() - ultimaCarga < 15000) return;
        ultimaCarga = Date.now();
        await cargarArbol();
    }
    addEventListener('hashchange', async () => { await refrescarSiHaceFalta(); mostrar(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarSiHaceFalta(); });

    vista.addEventListener('click', (e) => {
        if (e.target.closest('[data-reintentar]')) { datos = null; mostrar(); }
    });

    // ===== Foco de luz y red de nodos siguiendo al puntero; luz interna de cada tarjeta =====
    addEventListener('mousemove', (e) => {
        NexoRed.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px');
        foco.style.setProperty('--my', e.clientY + 'px');
        foco.classList.add('is-active');
        const t = e.target.closest && e.target.closest('.cat-card');
        if (t) {
            const r = t.getBoundingClientRect();
            t.style.setProperty('--mx', e.clientX - r.left + 'px');
            t.style.setProperty('--my', e.clientY - r.top + 'px');
        }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); foco.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('is-paused', document.hidden));

    // Botón "Inicio": sale con la cortina circular, igual que el resto de LIBREX
    const volver = document.querySelector('.cat-back'), cortina = $('pageCurtain');
    volver.setAttribute('href', CONFIG.inicio);
    volver.addEventListener('click', (e) => {
        e.preventDefault();
        const r = volver.getBoundingClientRect();
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', r.left + r.width / 2 + 'px'); cortina.style.setProperty('--cy', r.top + r.height / 2 + 'px');
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = CONFIG.inicio; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) { cortina.classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });

    mostrar();
})();

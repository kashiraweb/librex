/* LIBREX — Inicio: datos, renderizado, búsqueda, filtros, favoritos y navegación */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vincula el resto del proyecto) =====
    const NEXO_CONFIG = {
        acceso: 'auth.html',        // pantalla de acceso (sin sesión o al cerrar sesión)
        sesionKey: 'librex_sesion', // misma clave que guarda js/auth.js al iniciar sesión
        rutas: {                    // URL de cada pantalla; vacío = aún sin vincular (muestra un aviso)
            inicio: '', mercado: 'mercado.html', categorias: 'categorias.html', publicar: 'publicar.html', mensajes: 'mensajes.html', favoritos: 'favoritos.html',
            compras: 'mis-compras.html', tienda: 'mi-tienda.html', comunidades: '', comunicacion: 'comunicacion.html', configuracion: 'configuracion.html',
            notificaciones: '', perfil: '',
            producto: 'mercado.html'  // la ficha se abre en Mercado: mercado.html#producto-ID
        },
    };

    // ===== Iconos lineales (estilo Lucide) =====
    const I = {
        home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/><path d="M9 22v-6h6v6"/>',
        shop: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M9 20v-6h6v6"/>',
        grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
        'plus-circle': '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
        plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
        message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
        search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
        chevron: '<path d="m6 9 6 6 6-6"/>',
        arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
        phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
        shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
        watch: '<circle cx="12" cy="12" r="6"/><path d="M12 10v2l1 1"/><path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05"/><path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.64h2.72a2 2 0 0 0 2-1.64l.8-4"/>',
        car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
        palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
        wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
        shoe: '<path d="M2 17h20v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M3 17c0-4 1-7 3-9l3 2 4 1c3 0 6 2 7 6"/>',
        backpack: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5"/><path d="M8 10h8"/>',
        headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
        keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
        bike: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
        megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
        lamp: '<path d="m14 5-3 3 2 7 8-8-7-2Z"/><path d="m14 5-3 3-3-3 3-3 3 3Z"/><path d="M9.5 6.5 4 12l3 6"/><path d="M3 22v-2c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v2H3Z"/>'
    };
    const svg = (n, extra) => `<svg class="ico ${extra || ''}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;
    document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = svg(el.dataset.icon, el.hasAttribute('data-small') ? 'sm' : ''); });

    // ===== Datos (sustituir por la respuesta del servidor cuando se vincule) =====
    // Productos y categorías: salen del mismo catálogo de ejemplo que Mercado (js/mercado-datos.js), así las fichas coinciden
    const CATEGORIAS = [
        ['tecnologia', 'Tecnología', 'phone'], ['ropa', 'Ropa', 'shirt'], ['hogar', 'Hogar', 'home'], ['computadoras', 'Computadoras', 'keyboard'],
        ['vehiculos', 'Vehículos', 'car'], ['deportes', 'Deportes', 'bike'], ['herramientas', 'Herramientas', 'wrench'], [null, 'Más categorías', 'grid']
    ];
    const ICONO_CAT = { tecnologia: 'headphones', celulares: 'phone', computadoras: 'keyboard', ropa: 'shirt', hogar: 'home', electrodomesticos: 'lamp',
                        deportes: 'bike', juguetes: 'palette', vehiculos: 'car', herramientas: 'wrench', libros: 'grid', otros: 'grid' };
    const CATALOGO = (window.MERCADO_DEMO || []).filter((p) => p.disponible);
    const aProducto = (p) => ({ id: String(p.id), nombre: p.nombre, precio: Number(p.precio).toLocaleString('es-BO'), vendedor: '@' + p.vendedor,
        cat: p.categoria, icono: ICONO_CAT[p.categoria] || 'grid', imagen: p.imagen, min: Math.max(1, Math.round((Date.now() - new Date(p.fecha)) / 60000)) });
    const DESTACADOS = CATALOGO.filter((p) => p.destacado).slice(0, 4).map((p) => ({ ...aProducto(p), etiqueta: 'Destacado' }));
    const RECIENTES = [...CATALOGO].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 4).map(aProducto);

    // ===== Utilidades =====
    const $ = (id) => document.getElementById(id);
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function el(tag, cls, texto) { const e = document.createElement(tag); if (cls) e.className = cls; if (texto !== undefined) e.textContent = texto; return e; }
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cortina = $('pageCurtain'), aviso = $('toast');
    let timerAviso = null;
    function mostrarAviso(t) { aviso.textContent = t; aviso.classList.add('is-visible'); clearTimeout(timerAviso); timerAviso = setTimeout(() => aviso.classList.remove('is-visible'), 2600); }

    // ===== Navegación: si la ruta está vinculada va a ella; si no, avisa =====
    let origen = null;   // centro del elemento pulsado: la cortina se cierra desde ahí
    function ir(clave, etiqueta, query) {
        const url = NEXO_CONFIG.rutas[clave];
        if (!url) { mostrarAviso(etiqueta ? `La sección «${etiqueta}» se vinculará pronto.` : 'Esta sección se vinculará pronto.'); return; }
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', (origen ? origen.x : innerWidth / 2) + 'px');
        cortina.style.setProperty('--cy', (origen ? origen.y : innerHeight / 2) + 'px');
        cortina.classList.remove('is-open');
        setTimeout(() => { location.href = url + (query || ''); }, reducir ? 0 : 900);
    }
    function irAcceso() {
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', (origen ? origen.x : innerWidth / 2) + 'px');
        cortina.style.setProperty('--cy', (origen ? origen.y : innerHeight / 2) + 'px');
        cortina.classList.remove('is-open');
        setTimeout(() => { location.href = NEXO_CONFIG.acceso; }, reducir ? 0 : 900);
    }
    function cerrarSesion() {
        try { localStorage.removeItem(NEXO_CONFIG.sesionKey); } catch (_) { /* sin almacenamiento */ }
        irAcceso();
    }
    document.addEventListener('click', (e) => {
        const t = e.target.closest('[data-ruta]');
        if (!t) return;
        e.preventDefault();
        const rc = t.getBoundingClientRect();
        origen = { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 };
        if (window.NexoRed) NexoRed.onda(origen.x, origen.y, 24);   // onda de red al pulsar
        if (innerWidth <= 960) document.body.classList.remove('menu-open');
        if (t.dataset.ruta === 'salir') { cerrarSesion(); return; }
        if (t.dataset.ruta === 'inicio') { scrollTo({ top: 0, behavior: reducir ? 'auto' : 'smooth' }); return; }
        ir(t.dataset.ruta, t.getAttribute('aria-label') || (t.textContent || '').trim().replace(/\s+/g, ' ') || null);
    });
    $('menuBtn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
    $('sidebarVeil').addEventListener('click', () => document.body.classList.remove('menu-open'));

    // ===== Favoritos (se guardan en este navegador) =====
    let favs = new Set();
    try { favs = new Set(JSON.parse(localStorage.getItem('librex_favs') || '[]')); } catch (_) { /* sin almacenamiento */ }
    function guardarFavs() { try { localStorage.setItem('librex_favs', JSON.stringify([...favs])); } catch (_) { /* ignorar */ } registrarFechas([...favs]); }
    function registrarFechas(ids) {
        try {
            const f = JSON.parse(localStorage.getItem('librex_favs_fechas') || '{}'), n = {};
            ids.forEach((id) => { n[String(id)] = f[String(id)] || Date.now(); });
            localStorage.setItem('librex_favs_fechas', JSON.stringify(n));
        } catch { /* sin almacenamiento */ }
    }

    function pintarContador() { const b = $('favCount'); b.hidden = favs.size === 0; b.textContent = String(favs.size); }

    // ===== Renderizado =====
    function tiempo(min) { return min < 60 ? `Hace ${min} min` : min < 1440 ? `Hace ${Math.floor(min / 60)} h` : `Hace ${Math.floor(min / 1440)} d`; }
    function tarjeta(p, reciente) {
        const a = el('article', 'producto glow-card');
        a.dataset.cat = p.cat; a.dataset.q = norm(`${p.nombre} ${p.vendedor || ''}`); a.dataset.id = p.id;
        const foto = el('div', 'foto');
        const ph = el('span', 'ph'); ph.innerHTML = svg(p.icono); foto.append(ph);
        if (p.imagen) {
            const img = el('img'); img.src = p.imagen; img.alt = p.nombre; img.loading = 'lazy';
            img.addEventListener('error', () => img.remove());  // sin foto se queda el icono
            foto.append(img);
        }
        if (p.etiqueta) foto.append(el('span', 'tag', p.etiqueta));
        const fav = el('button', 'fav'); fav.type = 'button'; fav.dataset.fav = p.id; fav.innerHTML = svg('heart');
        const on = favs.has(p.id); fav.setAttribute('aria-pressed', String(on)); fav.setAttribute('aria-label', `Guardar ${p.nombre} en favoritos`);
        foto.append(fav);
        const info = el('div', 'info');
        info.append(el('h3', '', p.nombre), el('p', 'precio', `Bs. ${p.precio}`));
        if (reciente) { const t = el('p', 'meta', tiempo(p.min)); t.dataset.min = p.min; t.classList.add('t-pub'); info.append(t); }
        else info.append(el('p', 'meta', p.vendedor));
        a.append(foto, info);
        return a;
    }
    DESTACADOS.forEach((p) => $('destacados').append(tarjeta(p, false)));
    RECIENTES.forEach((p) => $('recientes').append(tarjeta(p, true)));
    CATEGORIAS.forEach(([clave, nombre, icono]) => {
        const b = el('button', 'cat'); b.type = 'button'; b.dataset.cat = clave || '';
        b.innerHTML = svg(icono); b.append(el('span', '', nombre)); b.setAttribute('aria-pressed', 'false');
        $('cats').append(b);
    });

    // ===== Búsqueda y filtro por categoría =====
    const estado = { q: '', cat: '' };
    function aplicarFiltros() {
        document.querySelectorAll('.producto').forEach((c) => {
            const ok = (!estado.q || c.dataset.q.includes(estado.q)) && (!estado.cat || c.dataset.cat === estado.cat);
            c.classList.toggle('is-off', !ok);
        });
        [['destacados', 'vacioDest'], ['recientes', 'vacioRec']].forEach(([g, v]) => {
            $(v).hidden = $(g).querySelector('.producto:not(.is-off)') !== null;
        });
    }
    let debounce = null;
    $('buscador').addEventListener('input', (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => { estado.q = norm(e.target.value.trim()); aplicarFiltros(); }, 120);
    });
    addEventListener('keydown', (e) => {
        const enCampo = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
        if (e.key === '/' && !enCampo) { e.preventDefault(); $('buscador').focus(); }
        if (e.key === 'Escape' && document.activeElement === $('buscador')) { $('buscador').value = ''; estado.q = ''; aplicarFiltros(); $('buscador').blur(); }
    });

    // ===== Clics delegados: categorías, favoritos y productos =====
    $('cats').addEventListener('click', (e) => {
        const b = e.target.closest('.cat'); if (!b) return;
        if (!b.dataset.cat) { ir('categorias', 'Más categorías'); return; }
        const quitar = estado.cat === b.dataset.cat;
        estado.cat = quitar ? '' : b.dataset.cat;
        $('cats').querySelectorAll('.cat').forEach((c) => { const on = c === b && !quitar; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
        aplicarFiltros();
    });
    document.querySelector('.main').addEventListener('click', (e) => {
        const f = e.target.closest('.fav');
        if (f) {
            e.stopPropagation();
            const id = f.dataset.fav, on = !favs.has(id);
            on ? favs.add(id) : favs.delete(id);
            f.setAttribute('aria-pressed', String(on));
            f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop');
            guardarFavs(); pintarContador();
            mostrarAviso(on ? 'Añadido a favoritos.' : 'Quitado de favoritos.');
            return;
        }
        const prod = e.target.closest('.producto');
        if (prod) ir('producto', 'La ficha del producto', `#producto-${encodeURIComponent(prod.dataset.id)}`);
    });

    // ===== Luz que sigue al cursor sobre las tarjetas =====
    document.addEventListener('mousemove', (e) => {
        const c = e.target.closest && e.target.closest('.glow-card'); if (!c) return;
        const r = c.getBoundingClientRect();
        c.style.setProperty('--gx', (e.clientX - r.left) + 'px'); c.style.setProperty('--gy', (e.clientY - r.top) + 'px');
    }, { passive: true });

    // ===== "Hace X min" se actualiza solo =====
    setInterval(() => {
        if (document.hidden) return;
        document.querySelectorAll('.t-pub').forEach((t) => { const m = Number(t.dataset.min) + 1; t.dataset.min = String(m); t.textContent = tiempo(m); });
    }, 60000);

    // ===== Fondo vivo: red de nodos y foco de luz que siguen al cursor =====
    const foco = $('cursorSpotlight');
    addEventListener('mousemove', (e) => {
        if (window.NexoRed) NexoRed.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px'); foco.style.setProperty('--my', e.clientY + 'px');
        foco.classList.add('is-active');
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => {
        if (window.NexoRed) NexoRed.puntero(null, null);
        foco.classList.remove('is-active');
    });
    document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('is-paused', document.hidden));

    // ===== Datos de usuario, entrada con cortina =====
    // Página protegida (todo local, sin servidor): sin sesión guardada vuelve al acceso.
    function mostrarUsuario(nombre) {
        $('usuarioTxt').textContent = nombre;
        $('avatar').textContent = nombre.charAt(0).toUpperCase();
        document.body.classList.remove('verificando');
    }
    let usuario = null;
    try { usuario = localStorage.getItem(NEXO_CONFIG.sesionKey); } catch (_) { /* sin almacenamiento */ }
    if (!usuario) location.replace(NEXO_CONFIG.acceso);
    else mostrarUsuario(usuario);
    pintarContador();
    const abrirCortina = () => requestAnimationFrame(() => requestAnimationFrame(() => cortina.classList.add('is-open')));
    addEventListener('load', abrirCortina);
    setTimeout(abrirCortina, 2500);
    addEventListener('pageshow', (e) => { if (e.persisted) { document.body.classList.remove('is-leaving'); cortina.classList.add('is-open'); } });
})();

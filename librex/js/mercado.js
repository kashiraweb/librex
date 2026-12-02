/* LIBREX — Mercado: catálogo dinámico, filtros, favoritos, detalle y contacto.
   Todo el HTML que genera usa las clases de tus estilos (auth.css / bienvenida.css). */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vincula el resto del proyecto) =====
    const CFG = {
        inicio: 'inicio.html',          // botón "Inicio"
        sesionKey: 'librex_sesion',     // misma clave que guarda js/auth.js
        mensajes: 'mensajes.html',      // recibe ?producto=ID&vendedor=ID&borrador=texto
        perfil: '',     // al existir el perfil: 'perfil.html' (recibe ?usuario=ID)
        avisoMs: 3000
    };
    const SIN_IMAGEN = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='%2306122d'/><path d='M150 190l40-50 30 36 20-24 30 38z' fill='none' stroke='%2300e5ff' stroke-opacity='.5' stroke-width='3'/></svg>";
    const ic = (d, cls = 'bubble-icon', w = 2) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    const CORAZON = 'M4.3 6.3a4.5 4.5 0 016.4 0L12 7.6l1.3-1.3a4.5 4.5 0 016.4 6.4L12 20l-7.7-7.3a4.5 4.5 0 010-6.4z';
    const PIN = 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z';

    const CATS = [
        ['tecnologia', 'Tecnología', 'M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2M7 7h10v10H7z'],
        ['celulares', 'Celulares y tablets', 'M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2'],
        ['computadoras', 'Computadoras y accesorios', 'M4 5h16v11H4zM2 20h20'],
        ['ropa', 'Ropa y accesorios', 'M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 01-8 0z'],
        ['hogar', 'Hogar y muebles', 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'],
        ['electrodomesticos', 'Electrodomésticos', 'M9 2v6M15 2v6M6 8h12v4a6 6 0 01-12 0zM12 18v4'],
        ['deportes', 'Deportes', 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
        ['juguetes', 'Juguetes y entretenimiento', 'M6 8h12a4 4 0 014 4v2a3 3 0 01-5 2l-1-2H8l-1 2a3 3 0 01-5-2v-2a4 4 0 014-4zM8 10v4M6 12h4M16 11h.01M18 13h.01'],
        ['vehiculos', 'Vehículos y accesorios', 'M5 16l1.5-6h11L19 16M3 16h18v3H3zM7 19v1M17 19v1'],
        ['herramientas', 'Herramientas y materiales', 'M21 7l-4 4-3-3 4-4a5 5 0 00-6 6L3 17l4 4 7-7a5 5 0 007-3z'],
        ['libros', 'Libros y educación', 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13'],
        ['otros', 'Otros productos', 'M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8']
    ];
    const ESTADOS = [['nuevo', 'Nuevo'], ['como_nuevo', 'Como nuevo'], ['usado', 'Usado'], ['reparar', 'Para reparar']];
    const BOLIVIA = { 'La Paz': ['La Paz', 'El Alto', 'Viacha'], 'Cochabamba': ['Cochabamba', 'Sacaba', 'Quillacollo', 'Colcapirhua', 'Tiquipaya'],
        'Santa Cruz': ['Santa Cruz de la Sierra', 'Montero', 'Warnes'], 'Oruro': ['Oruro'], 'Potosí': ['Potosí', 'Uyuni'], 'Chuquisaca': ['Sucre'],
        'Tarija': ['Tarija', 'Yacuiba'], 'Beni': ['Trinidad', 'Riberalta'], 'Pando': ['Cobija'] };

    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const bs = (n) => 'Bs ' + Number(n).toLocaleString('es-BO');
    const fecha = (f) => new Date(f).toLocaleDateString('es-BO');
    const nombreEstado = Object.fromEntries(ESTADOS);
    const cortina = $('pageCurtain');
    const st = { q: '', cats: new Set(), min: '', max: '', estados: new Set(), dep: '', ciu: '', noDisp: false, orden: 'relevancia' };
    let favs = new Set(), tAviso;

    // ===== Avisos y navegación (misma cortina que el resto de pantallas) =====
    function aviso(texto, tipo = 'info') {
        $('toastTxt').textContent = texto; $('toast').dataset.type = tipo; $('toast').classList.add('is-visible');
        clearTimeout(tAviso); tAviso = setTimeout(() => $('toast').classList.remove('is-visible'), CFG.avisoMs);
    }
    function irA(url) {
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
    addEventListener('pageshow', (e) => { if (e.persisted) cortina.classList.remove('is-closing'); });
    $('volverInicio').addEventListener('click', (e) => { e.preventDefault(); irA(CFG.inicio); });

    // ===== DATOS (solo parte visual: sin servidor ni base de datos) =====
    // Los productos salen de js/mercado-datos.js (datos de demostración) y los favoritos se guardan en el navegador.
    const DEMO = window.MERCADO_DEMO || [];
    const FAV_KEY = 'librex_favs';   // la misma clave que usa Inicio: los favoritos se comparten
    const leerFavs = () => { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; } };
    const guardarFavs = (l) => { try { localStorage.setItem(FAV_KEY, JSON.stringify(l)); } catch { /* sin almacenamiento */ } registrarFechas(l); };
    function registrarFechas(ids) {
        try {
            const f = JSON.parse(localStorage.getItem('librex_favs_fechas') || '{}'), n = {};
            ids.forEach((id) => { n[String(id)] = f[String(id)] || Date.now(); });
            localStorage.setItem('librex_favs_fechas', JSON.stringify(n));
        } catch { /* sin almacenamiento */ }
    }

    const ORDEN = {
        relevancia: (a, b) => (b.destacado - a.destacado) || (new Date(b.fecha) - new Date(a.fecha)),
        recientes: (a, b) => new Date(b.fecha) - new Date(a.fecha), antiguos: (a, b) => new Date(a.fecha) - new Date(b.fecha),
        precio_asc: (a, b) => a.precio - b.precio, precio_desc: (a, b) => b.precio - a.precio
    };
    const lista = (v) => (v || '').split(',').filter(Boolean);
    function filtrar(p) {
        const t = (p.get('q') || '').trim().toLowerCase(), cats = lista(p.get('categoria')), ests = lista(p.get('estado'));
        const min = p.get('min'), max = p.get('max');
        return DEMO.filter((x) =>
            (p.get('disponibilidad') === 'todos' || x.disponible)
            && (!t || [x.nombre, x.descripcion, x.categoria, x.caracteristicas.Marca, x.caracteristicas.Modelo].join(' ').toLowerCase().includes(t))
            && (!cats.length || cats.includes(x.categoria)) && (!ests.length || ests.includes(x.estado))
            && (min === null || min === '' || x.precio >= +min) && (max === null || max === '' || x.precio <= +max)
            && (!p.get('departamento') || x.departamento === p.get('departamento')) && (!p.get('ciudad') || x.ciudad === p.get('ciudad'))
            && (p.get('destacado') !== '1' || x.destacado) && (p.get('oferta') !== '1' || (x.precioAnterior && x.precioAnterior > x.precio))
            && (!p.get('vendedor') || String(x.vendedorId) === p.get('vendedor')) && (!p.get('excluir') || String(x.id) !== p.get('excluir')))
            .sort(ORDEN[p.get('orden')] || ORDEN.relevancia).slice(0, +p.get('limite') || 60);
    }
    async function datos(ruta, opc) {
        await new Promise((r) => setTimeout(r, 280));                       // breve espera para mostrar el estado de carga
        const [camino, consulta] = ruta.split('?'), q = new URLSearchParams(consulta || '');
        if (camino === '/mercado/productos') return { productos: filtrar(q) };
        let m = camino.match(/^\/mercado\/productos\/(\d+)$/);
        if (m) { const x = DEMO.find((d) => String(d.id) === m[1]); if (!x) throw new Error('http'); return x; }
        if (camino === '/favoritos/ids') return { ids: leerFavs() };
        m = camino.match(/^\/favoritos\/(\d+)$/);
        if (m && opc && opc.method === 'POST') {
            const l = leerFavs().map(String), i = l.indexOf(m[1]);
            i >= 0 ? l.splice(i, 1) : l.push(m[1]); guardarFavs(l);
            return { favorito: i < 0 };
        }
        throw new Error('http');
    }
    const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();

    // ===== Tarjetas y estados =====
    function tarjeta(p, i) {
        const off = p.precioAnterior && p.precioAnterior > p.precio ? Math.round((1 - p.precio / p.precioAnterior) * 100) : 0;
        const fav = favs.has(String(p.id));
        return `<article class="auth-card m-card" tabindex="0" data-id="${esc(p.id)}" style="animation-delay:${Math.min(i, 8) * 50}ms">
            <div class="m-media">
              <img class="m-img" loading="lazy" decoding="async" alt="${esc(p.nombre)}" src="${esc(p.imagen || SIN_IMAGEN)}" onerror="this.onerror=null;this.src='${SIN_IMAGEN}'">
              <span class="commerce-bubble m-tag">${esc(nombreEstado[p.estado] || p.estado)}</span>
              ${off ? `<span class="commerce-bubble m-tag m-off">-${off}%</span>` : ''}
              <button type="button" class="toggle-pass-btn m-heart${fav ? ' on' : ''}" data-fav="${esc(p.id)}" aria-pressed="${fav}" aria-label="Favoritos">${ic(CORAZON, '', 1.9)}</button>
            </div>
            <div class="m-body">
              <h3 class="form-title m-name">${esc(p.nombre)}</h3>
              <p class="m-price"><span class="brand-nexo">${bs(p.precio)}</span>${off ? `<span class="m-old">${bs(p.precioAnterior)}</span>` : ''}</p>
              <p class="form-subtitle m-meta">${esc(p.ubicacion)}</p>
              <p class="form-subtitle m-meta">@${esc(p.vendedor)}${p.disponible === false ? ' · No disponible' : ''}</p>
            </div></article>`;
    }
    const esqueleto = (n) => Array(n).fill('<div class="auth-card m-skel"></div>').join('');
    const vacio = (t) => `<div class="auth-toast is-visible m-empty" data-type="info">${t}</div>`;
    const errorCarga = () => `<div class="auth-toast is-visible m-empty" data-type="error">No pudimos cargar los productos. Inténtalo nuevamente.
        <button type="button" class="btn-nexo" data-reintentar><span class="btn-content"><span>Reintentar</span></span></button></div>`;

    async function cargar(id, params, textoVacio) {
        const g = $(id); g.innerHTML = esqueleto(4);
        try {
            const { productos } = await datos('/mercado/productos?' + qs(params));
            g.innerHTML = productos.length ? productos.map(tarjeta).join('') : vacio(textoVacio);
        } catch { g.innerHTML = errorCarga(); }
    }
    const params = () => ({ q: st.q, categoria: [...st.cats].join(','), min: st.min, max: st.max, estado: [...st.estados].join(','),
        departamento: st.dep, ciudad: st.ciu, disponibilidad: st.noDisp ? 'todos' : 'disponibles', orden: st.orden });
    const hayFiltros = () => st.q || st.cats.size || st.min || st.max || st.estados.size || st.dep || st.ciu || st.noDisp;
    const cargarTodos = () => cargar('gTodos', params(), hayFiltros() ? 'No encontramos productos que coincidan con tu búsqueda.' : 'Todavía no hay productos publicados en esta sección.');
    function cargarTodo() {
        cargar('gDest', { destacado: 1, limite: 8 }, 'Todavía no hay productos publicados en esta sección.');
        cargarTodos();
        cargar('gOfertas', { oferta: 1, limite: 8 }, 'Próximamente habrá nuevas oportunidades.');
        cargar('gRec', { orden: 'recientes', limite: 8 }, 'Todavía no hay productos publicados en esta sección.');
    }

    // ===== Favoritos =====
    async function alternarFav(id) {
        try {
            const { favorito } = await datos('/favoritos/' + encodeURIComponent(id), { method: 'POST' });
            favorito ? favs.add(String(id)) : favs.delete(String(id));
            document.querySelectorAll(`.m-heart[data-fav="${CSS.escape(String(id))}"]`).forEach((b) => { b.classList.toggle('on', favorito); b.setAttribute('aria-pressed', favorito); });
            aviso(favorito ? 'Añadido a favoritos' : 'Eliminado de favoritos', 'ok');
        } catch {
            aviso('No se pudo actualizar. Inténtalo nuevamente.', 'error');
        }
    }

    // ===== Detalle del producto =====
    async function abrirDetalle(id) {
        $('vistaLista').hidden = true;
        const v = $('vistaDetalle'); v.hidden = false; v.innerHTML = `<div class="m-grid">${esqueleto(2)}</div>`; $('mercado').parentElement.scrollTo(0, 0);
        try {
            const p = await datos('/mercado/productos/' + encodeURIComponent(id));
            const fotos = p.imagenes?.length ? p.imagenes : [SIN_IMAGEN];
            const off = p.precioAnterior && p.precioAnterior > p.precio;
            const filas = [['Estado', nombreEstado[p.estado] || p.estado], ['Categoría', (CATS.find((c) => c[0] === p.categoria) || [])[1] || p.categoria],
                ['Publicado', p.fecha ? fecha(p.fecha) : ''], ['Ubicación', p.ubicacion], ...Object.entries(p.caracteristicas || {})].filter(([, x]) => x !== '' && x != null);
            const fav = favs.has(String(p.id));
            v.innerHTML = `<button type="button" class="btn-nexo" id="volver"><span class="btn-content">${ic('M15 19l-7-7 7-7')}<span>Volver a Mercado</span></span></button>
              <div class="m-det">
                <div class="auth-card"><img class="m-main" id="foto" src="${esc(fotos[0])}" alt="${esc(p.nombre)}">
                  <div class="m-thumbs">${fotos.map((f, i) => `<img src="${esc(f)}" alt="Foto ${i + 1}" class="${i ? '' : 'on'}">`).join('')}</div></div>
                <div>
                  <div class="auth-card m-box">
                    <h1 class="form-title">${esc(p.nombre)}</h1>
                    <p class="m-price" style="font-size:1.7rem"><span class="brand-nexo">${bs(p.precio)}</span>${off ? `<span class="m-old">${bs(p.precioAnterior)}</span>` : ''}</p>
                    <p class="form-subtitle">${p.disponible === false ? 'Este producto ya no se encuentra disponible.' : 'Disponible'}</p>
                    <dl class="m-dl">${filas.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl></div>
                  <div class="auth-card m-box"><h2 class="form-title">Descripción del producto</h2><p class="form-subtitle">${esc(p.descripcion) || 'El vendedor no añadió descripción.'}</p></div>
                  <div class="auth-card m-box"><h2 class="form-title">Vendedor</h2>
                    <p class="form-subtitle">@${esc(p.vendedor)}<br>${esc(p.ubicacion)}${p.vendedorDesde ? `<br>Miembro desde ${fecha(p.vendedorDesde)}` : ''}</p>
                    <div class="m-row"><a class="btn-nexo" ${CFG.perfil ? `href="${CFG.perfil}?usuario=${encodeURIComponent(p.vendedorId)}"` : 'href="#" data-pronto'}><span class="btn-content"><span>Ver perfil</span></span></a></div></div>
                  <div class="m-row">
                    <button type="button" class="btn-auth-submit" id="contactar" ${p.disponible === false ? 'disabled' : ''}>Contactar vendedor</button>
                    <button type="button" class="btn-nexo" id="favDet"><span class="btn-content"><span>${fav ? 'En favoritos' : 'Añadir a favoritos'}</span></span></button>
                    <button type="button" class="btn-nexo" id="compartir"><span class="btn-content"><span>Compartir producto</span></span></button></div>
                </div></div>
              <section><div class="form-heading"><h2 class="form-title">Más productos de este vendedor</h2></div><div class="m-grid" id="gVend"></div></section>`;
            document.title = p.nombre + ' — LIBREX';
            $('volver').onclick = () => { location.hash = ''; };
            v.querySelector('.m-thumbs').onclick = (e) => {
                if (e.target.tagName !== 'IMG') return; $('foto').src = e.target.src;
                v.querySelectorAll('.m-thumbs img').forEach((i) => i.classList.toggle('on', i === e.target));
            };
            $('contactar').onclick = () => {
                const b = encodeURIComponent('Hola, estoy interesado en este producto. ¿Sigue disponible?');
                if (!CFG.mensajes) { aviso('La mensajería se vinculará pronto.', 'info'); return; }
                let sesion = null;
                try { sesion = localStorage.getItem(CFG.sesionKey); } catch { /* sin almacenamiento */ }
                if (!sesion) { aviso('Inicia sesión para contactar al vendedor.', 'info'); return; }
                if (p.propio) { aviso('Esta publicación es tuya.', 'info'); return; }
                irA(`${CFG.mensajes}?producto=${encodeURIComponent(p.id)}&vendedor=${encodeURIComponent(p.vendedorId)}&borrador=${b}`);
            };
            $('favDet').onclick = async () => { await alternarFav(p.id); $('favDet').querySelector('span span').textContent = favs.has(String(p.id)) ? 'En favoritos' : 'Añadir a favoritos'; };
            $('compartir').onclick = async () => {
                const url = location.href.split('#')[0] + '#producto-' + p.id;
                try { if (navigator.share) await navigator.share({ title: p.nombre, url }); else { await navigator.clipboard.writeText(url); aviso('Enlace copiado', 'ok'); } } catch { /* cancelado */ }
            };
            cargar('gVend', { vendedor: p.vendedorId, excluir: p.id, limite: 8 }, 'Este vendedor no tiene más publicaciones activas.');
        } catch {
            v.innerHTML = `<button type="button" class="btn-nexo" id="volver"><span class="btn-content"><span>Volver</span></span></button><div class="m-grid">${vacio('Este producto ya no se encuentra disponible.')}</div>`;
            $('volver').onclick = () => { location.hash = ''; };
        }
    }
    function ruta() {
        const m = location.hash.match(/^#producto-(.+)$/);
        if (m) abrirDetalle(decodeURIComponent(m[1]));
        else { $('vistaDetalle').hidden = true; $('vistaLista').hidden = false; document.title = 'Mercado — LIBREX'; }
    }

    // ===== Controles: categorías, filtros, ubicación =====
    $('cats').innerHTML = CATS.map(([id, n, d]) => `<button type="button" class="commerce-bubble m-cat" data-cat="${id}">${ic(d)}<span>${n}</span></button>`).join('');
    $('fCats').innerHTML = CATS.map(([id, n]) => `<label class="form-subtitle"><input type="checkbox" name="cat" value="${id}"> ${n}</label>`).join('');
    $('fEst').innerHTML = ESTADOS.map(([id, n]) => `<label class="form-subtitle"><input type="checkbox" name="est" value="${id}"> ${n}</label>`).join('');
    $('fDep').insertAdjacentHTML('beforeend', Object.keys(BOLIVIA).map((d) => `<option>${d}</option>`).join(''));
    $('fDep').onchange = () => { $('fCiu').innerHTML = '<option value="">Ciudad o municipio</option>' + (BOLIVIA[$('fDep').value] || []).map((c) => `<option>${c}</option>`).join(''); };

    function sincCats() {
        document.querySelectorAll('.m-cat').forEach((b) => b.classList.toggle('on', st.cats.has(b.dataset.cat)));
        document.querySelectorAll('[name=cat]').forEach((c) => { c.checked = st.cats.has(c.value); });
    }
    const irATodos = () => $('secTodos').scrollIntoView({ behavior: 'smooth' });
    $('cats').onclick = (e) => {
        const b = e.target.closest('.m-cat'); if (!b) return;
        const ya = st.cats.has(b.dataset.cat); st.cats.clear(); if (!ya) st.cats.add(b.dataset.cat);
        sincCats(); cargarTodos(); irATodos();
    };
    $('formBuscar').onsubmit = (e) => { e.preventDefault(); st.q = $('q').value.trim(); cargarTodos(); irATodos(); };
    $('q').oninput = () => { $('limpiarQ').hidden = !$('q').value; };
    $('limpiarQ').onclick = () => { $('q').value = ''; st.q = ''; $('limpiarQ').hidden = true; cargarTodos(); $('q').focus(); };
    $('btnFiltros').onclick = () => { const f = $('filtros'); f.hidden = !f.hidden; $('btnFiltros').setAttribute('aria-expanded', String(!f.hidden)); };
    $('filtros').onsubmit = (e) => {
        e.preventDefault();
        if ($('fMin').value && $('fMax').value && +$('fMin').value > +$('fMax').value) { aviso('El precio mínimo no puede superar al máximo.', 'error'); return; }
        st.cats = new Set([...document.querySelectorAll('[name=cat]:checked')].map((c) => c.value));
        st.estados = new Set([...document.querySelectorAll('[name=est]:checked')].map((c) => c.value));
        Object.assign(st, { min: $('fMin').value, max: $('fMax').value, dep: $('fDep').value, ciu: $('fCiu').value, noDisp: $('fNoDisp').checked });
        sincCats(); cargarTodos();
    };
    $('filtros').onreset = () => {
        Object.assign(st, { cats: new Set(), min: '', max: '', estados: new Set(), dep: '', ciu: '', noDisp: false });
        setTimeout(() => { $('fCiu').innerHTML = '<option value="">Ciudad o municipio</option>'; sincCats(); cargarTodos(); });
    };
    $('orden').onchange = () => { st.orden = $('orden').value; cargarTodos(); };

    // Clics y teclado dentro de las tarjetas (delegación)
    $('mercado').addEventListener('click', (e) => {
        const f = e.target.closest('.m-heart'); if (f) { e.stopPropagation(); alternarFav(f.dataset.fav); return; }
        if (e.target.closest('[data-reintentar]')) { cargarTodo(); return; }
        if (e.target.closest('[data-pronto]')) { e.preventDefault(); aviso('El perfil público se vinculará pronto.', 'info'); return; }
        const c = e.target.closest('.m-card'); if (c) location.hash = 'producto-' + encodeURIComponent(c.dataset.id);
    });
    $('mercado').addEventListener('keydown', (e) => {
        const c = e.target.closest('.m-card'); if (c && e.key === 'Enter' && e.target === c) location.hash = 'producto-' + encodeURIComponent(c.dataset.id);
    });
    addEventListener('hashchange', ruta);

    // ===== Dinámica visual compartida: foco de luz, red de nodos y pausa =====
    const foco = $('cursorSpotlight');
    addEventListener('mousemove', (e) => {
        NexoRed.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px'); foco.style.setProperty('--my', e.clientY + 'px'); foco.classList.add('is-active');
    }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); foco.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));

    (async function iniciar() {
        try { favs = new Set(((await datos('/favoritos/ids')).ids || []).map(String)); } catch { /* sin favoritos guardados */ }
        cargarTodo(); ruta();
    })();
})();

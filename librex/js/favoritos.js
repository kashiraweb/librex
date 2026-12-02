/* LIBREX — Favoritos (parte visual). Toda la conexión con el resto del proyecto está en FAV_CONFIG y en "datos". */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vinculará el resto del proyecto) =====
    const FAV_CONFIG = {
        inicio: 'inicio.html',                                // botón "Volver al inicio"
        acceso: 'auth.html',                                  // sin sesión vuelve al acceso
        sesionKey: 'librex_sesion',                           // misma clave que guarda js/auth.js
        favsKey: 'librex_favs',                               // ids guardados: los comparten Mercado e Inicio
        fechasKey: 'librex_favs_fechas',                      // cuándo se guardó cada uno
        mercado: 'mercado.html',                              // botón "Explorar Mercado"
        detalle: (id) => 'mercado.html#producto-' + id,       // la ficha vive en Mercado
        mensajes: (p) => 'mensajes.html?producto=' + encodeURIComponent(p.id) + '&vendedor=' + encodeURIComponent(p.vendedorId)
            + '&borrador=' + encodeURIComponent('Hola, estoy interesado en este producto. ¿Sigue disponible?'),
        enlacePublico: (p) => new URL('mercado.html#producto-' + p.id, location.href).href,
        // Categorías oficiales de LIBREX (las mismas de Mercado)
        categorias: ['Tecnología', 'Celulares y tablets', 'Computadoras y accesorios', 'Ropa y accesorios', 'Hogar y muebles', 'Electrodomésticos', 'Deportes', 'Juguetes y entretenimiento', 'Vehículos y accesorios', 'Herramientas y materiales', 'Libros y educación', 'Otros productos'],
        moneda: 'Bs'
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    let sesion = null;
    try { sesion = localStorage.getItem(FAV_CONFIG.sesionKey); } catch { /* sin almacenamiento */ }
    if (!sesion) { location.replace(FAV_CONFIG.acceso); return; }

    // ===== DATOS: único punto que se cambiará por el servidor =====
    // Modo local: los favoritos son los ids que guardan Mercado e Inicio en el navegador; los datos del producto salen del catálogo de Mercado.
    // Con servidor: sustituir obtener() y quitar() por llamadas reales.
    const dia = 864e5;
    const NOMBRE_CAT = { tecnologia: 'Tecnología', celulares: 'Celulares y tablets', computadoras: 'Computadoras y accesorios', ropa: 'Ropa y accesorios', hogar: 'Hogar y muebles',
        electrodomesticos: 'Electrodomésticos', deportes: 'Deportes', juguetes: 'Juguetes y entretenimiento', vehiculos: 'Vehículos y accesorios', herramientas: 'Herramientas y materiales',
        libros: 'Libros y educación', otros: 'Otros productos' };
    const NOMBRE_ESTADO = { nuevo: 'Nuevo', como_nuevo: 'Como nuevo', usado: 'Usado', reparar: 'Para reparar' };
    const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
    const datos = {
        async obtener() {
            const ids = leer(FAV_CONFIG.favsKey, []).map(String), fechas = leer(FAV_CONFIG.fechasKey, {}), catalogo = window.MERCADO_DEMO || [];
            return ids.map((id, i) => {
                const p = catalogo.find((x) => String(x.id) === id); if (!p) return null;
                const c = p.caracteristicas || {};
                return { id: Number(p.id), nombre: p.nombre, marca: c.Marca || '', modelo: c.Modelo || '', descripcion: p.descripcion || '', precio: Number(p.precio),
                    precioAnterior: p.precioAnterior || null, estado: NOMBRE_ESTADO[p.estado] || '', categoria: NOMBRE_CAT[p.categoria] || 'Otros productos',
                    ubicacion: p.ciudad || p.ubicacion || '', vendedor: p.vendedor, vendedorId: p.vendedorId, propio: Boolean(p.propio), imagen: p.imagen,
                    guardado: fechas[id] || Date.now() - (ids.length - i) * 1000, disponibilidad: p.disponible === false ? 'no_disponible' : 'disponible' };
            }).filter(Boolean);
        },
        async quitar(id) {
            const k = String(id);
            try {
                localStorage.setItem(FAV_CONFIG.favsKey, JSON.stringify(leer(FAV_CONFIG.favsKey, []).map(String).filter((x) => x !== k)));
                const f = leer(FAV_CONFIG.fechasKey, {}); delete f[k]; localStorage.setItem(FAV_CONFIG.fechasKey, JSON.stringify(f));
            } catch { throw new Error('sin almacenamiento'); }
        }
    };

    // ===== Utilidades =====
    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const bs = (n) => FAV_CONFIG.moneda + ' ' + Number(n).toLocaleString('es-BO');
    const disp = (p) => p.disponibilidad === 'disponible';
    function hace(f) {
        const d = Math.floor((Date.now() - f) / dia);
        return d < 1 ? 'Guardado hoy' : d === 1 ? 'Guardado ayer' : d < 30 ? `Guardado hace ${d} días` : 'Guardado hace más de un mes';
    }
    const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
    const IC = {
        corazon: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.6 5c2 0 3.5 1 5.4 3 1.9-2 3.4-3 5.4-3C21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21z"/></svg>',
        caja: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>',
        chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/></svg>',
        compartir: '<svg class="ico" viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/></svg>'
    };

    // ===== Estado =====
    const e = { todos: [], filtro: 'todos', orden: 'rec', texto: '', cat: null, vista: 'grid', cargando: true, error: false };
    const FILTROS = [['todos', 'Todos'], ['disp', 'Disponibles'], ['nodisp', 'Sin disponibilidad'], ['nuevo', 'Nuevos'], ['usado', 'Usados'], ['oferta', 'En oferta']];
    const cumple = {
        todos: () => true, disp, nodisp: (p) => !disp(p), nuevo: (p) => p.estado === 'Nuevo',
        usado: (p) => p.estado === 'Usado', oferta: (p) => p.precioAnterior > p.precio
    };
    const ordenes = {
        rec: (a, b) => b.guardado - a.guardado, ant: (a, b) => a.guardado - b.guardado,
        pmen: (a, b) => a.precio - b.precio, pmay: (a, b) => b.precio - a.precio,
        az: (a, b) => a.nombre.localeCompare(b.nombre, 'es'), za: (a, b) => b.nombre.localeCompare(a.nombre, 'es')
    };
    function visibles() {
        const q = norm(e.texto.trim());
        return e.todos.filter((p) => cumple[e.filtro](p) && (!e.cat || p.categoria === e.cat) &&
            (!q || norm([p.nombre, p.marca, p.modelo, p.categoria, p.descripcion].join(' ')).includes(q))).sort(ordenes[e.orden]);
    }

    // ===== Dibujo =====
    const lista = $('favLista');
    function estado(titulo, texto, boton) {
        return `<div class="fav-estado"><div class="fav-heart" aria-hidden="true">${IC.corazon}</div><h2>${titulo}</h2><p>${texto}</p>${boton || ''}</div>`;
    }
    function tarjeta(p, k) {
        const ok = disp(p);
        const etq = ok ? '<span class="fav-etq ok">Disponible</span>' : `<span class="fav-etq mal">${p.disponibilidad === 'vendido' ? 'Vendido' : 'Ya no está disponible'}</span>`;
        const oferta = p.precioAnterior > p.precio ? `<s>${bs(p.precioAnterior)}</s><em>-${Math.round((1 - p.precio / p.precioAnterior) * 100)}%</em>` : '';
        return `<article class="fav-card" data-id="${p.id}" style="--k:${Math.min(k, 12)}">
          <div class="fav-img">${p.imagen ? `<img src="${esc(p.imagen)}" alt="" loading="lazy">` : IC.caja}
            <button type="button" class="fav-corazon" data-a="quitar" aria-label="Quitar ${esc(p.nombre)} de favoritos">${IC.corazon}</button>${etq}</div>
          <div class="fav-info">
            <h3 class="fav-nombre">${esc(p.nombre)}</h3>
            <div class="fav-precio"><b>${bs(p.precio)}</b>${oferta}</div>
            <div class="fav-datos"><span>${esc(p.estado)}</span><span>${esc(p.categoria)}</span><span>${esc(p.ubicacion)}</span><span>@${esc(p.vendedor)}</span></div>
            <div class="fav-guardado">${hace(p.guardado)}</div>
            <div class="fav-acciones">
              <button type="button" class="fav-btn fav-prim" data-a="ver"><span>Ver producto</span></button>
              <button type="button" class="fav-btn solo" data-a="contactar" aria-label="Contactar al vendedor" title="${ok ? 'Contactar al vendedor' : 'Ya no está disponible'}" ${ok ? '' : 'disabled'}>${IC.chat}</button>
              <button type="button" class="fav-btn solo" data-a="compartir" aria-label="Compartir producto" title="Compartir">${IC.compartir}</button>
            </div></div></article>`;
    }
    function resumen() {
        const t = e.todos, d = t.filter(disp).length;
        const cats = new Set(t.map((p) => p.categoria)).size;
        const ultimo = t.slice().sort(ordenes.rec)[0];
        $('favMeta').textContent = t.length ? `${plural(t.length, 'producto guardado', 'productos guardados')} · ${plural(cats, 'categoría representada', 'categorías representadas')}${t.length - d ? ` · ${plural(t.length - d, 'publicación requiere revisión', 'publicaciones requieren revisión')}` : ''}` : '';
        $('favResumen').innerHTML =
            `<div class="fav-dato"><b>${t.length}</b><span>Total de favoritos</span></div>` +
            `<div class="fav-dato ok"><b>${d}</b><span>Disponibles</span></div>` +
            `<div class="fav-dato mal"><b>${t.length - d}</b><span>Sin disponibilidad</span></div>` +
            `<div class="fav-dato"><b>${t.filter((p) => Date.now() - p.guardado < 7 * dia).length}</b><span>Guardados esta semana</span>${ultimo ? `<small>Último: ${esc(ultimo.nombre)}</small>` : ''}</div>`;
        $('favFiltros').innerHTML = FILTROS.map(([k, n]) => `<button type="button" class="fav-chip${e.filtro === k ? ' is-active' : ''}" data-f="${k}" aria-pressed="${e.filtro === k}">${n}</button>`).join('');
        const con = FAV_CONFIG.categorias.filter((c) => t.some((p) => p.categoria === c));
        $('favCats').hidden = !con.length;
        $('favCats').innerHTML = con.length ? `<button type="button" class="fav-cat${e.cat ? '' : ' is-active'}" data-c="">Todas</button>` +
            con.map((c) => `<button type="button" class="fav-cat${e.cat === c ? ' is-active' : ''}" data-c="${esc(c)}">${esc(c)} <b>${t.filter((p) => p.categoria === c).length}</b></button>`).join('') : '';
    }
    function pintar() {
        lista.classList.toggle('es-lista', e.vista === 'list');
        $('favLimpiar').hidden = !e.texto;
        if (e.cargando) { lista.innerHTML = '<div class="fav-sk"></div>'.repeat(6); return; }
        if (e.error) { lista.innerHTML = estado('No pudimos cargar tus favoritos', 'Revisa tu conexión e inténtalo de nuevo.', '<button type="button" class="fav-btn fav-prim" data-a="reintentar">Volver a intentar</button>'); return; }
        resumen();
        if (!e.todos.length) { lista.innerHTML = estado('Tu colección comienza aquí.', 'Guarda los productos que te interesen y vuelve a encontrarlos fácilmente cuando quieras.', '<a class="fav-btn fav-prim" href="' + FAV_CONFIG.mercado + '">Explorar Mercado</a>'); return; }
        const v = visibles();
        if (!v.length) {
            lista.innerHTML = e.texto
                ? estado('No encontramos ese producto.', 'Prueba con otro nombre o palabra clave.', '<button type="button" class="fav-btn" data-a="limpiar">Limpiar búsqueda</button>')
                : e.cat ? estado('Aún no hay favoritos en esta categoría.', 'Los productos que guardes de ella aparecerán aquí.', '<button type="button" class="fav-btn" data-a="todas">Ver todas las categorías</button>')
                : estado('Nada coincide con este filtro.', 'Cambia el filtro para ver el resto de tu colección.', '<button type="button" class="fav-btn" data-a="todas">Mostrar todos</button>');
            return;
        }
        lista.innerHTML = v.map(tarjeta).join('');
    }

    // ===== Carga =====
    async function cargar() {
        e.cargando = true; e.error = false; pintar();
        try { e.todos = await datos.obtener(); } catch { e.error = true; }
        e.cargando = false; pintar();
    }

    // ===== Aviso y confirmación =====
    let tAviso;
    function aviso(t) { const el = $('favToast'); el.textContent = t; el.classList.add('is-visible'); clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove('is-visible'), 2600); }
    let pendiente = null, foco = null;
    function confirmar(p) {
        pendiente = p; foco = document.activeElement;
        $('favModalP').textContent = `«${p.nombre}» dejará de aparecer en tu colección.`;
        $('favModal').hidden = false; $('favNo').focus();
    }
    function cerrar() { $('favModal').hidden = true; pendiente = null; if (foco) foco.focus(); }
    async function quitar() {
        const p = pendiente; if (!p) return; cerrar();
        const card = lista.querySelector(`[data-id="${p.id}"]`);
        try {
            await datos.quitar(p.id);
            card?.classList.add('is-saliendo');
            setTimeout(() => { e.todos = e.todos.filter((x) => x.id !== p.id); if (e.cat && !e.todos.some((x) => x.categoria === e.cat)) e.cat = null; pintar(); aviso('Quitado de favoritos'); }, 330);
        } catch { aviso('No se pudo quitar. Inténtalo de nuevo.'); }
    }
    async function compartir(p) {
        const url = FAV_CONFIG.enlacePublico(p);
        try { if (navigator.share) { await navigator.share({ title: p.nombre, url }); return; } } catch { return; }
        try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { aviso('No se pudo copiar el enlace'); }
    }
    function irA(url, x, y) {
        document.body.classList.add('is-leaving');
        const c = $('pageCurtain'); c.style.setProperty('--cx', x + 'px'); c.style.setProperty('--cy', y + 'px'); c.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }

    // ===== Eventos =====
    lista.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, card = b.closest('.fav-card'), p = card && e.todos.find((x) => x.id === Number(card.dataset.id));
        const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        if (a === 'quitar' && p) { b.classList.add('is-latido'); confirmar(p); }
        else if (a === 'ver' && p) irA(FAV_CONFIG.detalle(p.id), cx, cy);
        else if (a === 'contactar' && p && disp(p)) { if (p.propio) aviso('Esta publicación es tuya.'); else irA(FAV_CONFIG.mensajes(p), cx, cy); }
        else if (a === 'compartir' && p) compartir(p);
        else if (a === 'reintentar') cargar();
        else if (a === 'limpiar') { e.texto = ''; $('favBuscar').value = ''; pintar(); }
        else if (a === 'todas') { e.cat = null; e.filtro = 'todos'; pintar(); }
    });
    $('favFiltros').addEventListener('click', (ev) => { const b = ev.target.closest('[data-f]'); if (b) { e.filtro = b.dataset.f; pintar(); } });
    $('favCats').addEventListener('click', (ev) => { const b = ev.target.closest('[data-c]'); if (b) { e.cat = b.dataset.c || null; pintar(); } });
    $('favBuscar').addEventListener('input', (ev) => { e.texto = ev.target.value; pintar(); });
    $('favLimpiar').addEventListener('click', () => { e.texto = ''; $('favBuscar').value = ''; pintar(); $('favBuscar').focus(); });
    $('favOrden').addEventListener('change', (ev) => { e.orden = ev.target.value; pintar(); });
    document.querySelector('.fav-vista').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-vista]'); if (!b) return; e.vista = b.dataset.vista;
        document.querySelectorAll('.fav-vista button').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
        pintar();
    });
    $('favFiltrosBtn').addEventListener('click', () => { const ab = $('favPanel').classList.toggle('is-abierto'); $('favFiltrosBtn').setAttribute('aria-expanded', String(ab)); });
    $('favNo').addEventListener('click', cerrar); $('favSi').addEventListener('click', quitar);
    $('favModal').addEventListener('click', (ev) => { if (ev.target === $('favModal')) cerrar(); });
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('favModal').hidden) cerrar(); });

    $('favVolver').addEventListener('click', (ev) => { const r = ev.currentTarget.getBoundingClientRect(); irA(FAV_CONFIG.inicio, r.left + r.width / 2, r.top + r.height / 2); });

    // Puntero: foco de luz y red de nodos (igual que el resto de LIBREX)
    const spot = $('cursorSpotlight');
    addEventListener('mousemove', (ev) => { NexoRed.puntero(ev.clientX, ev.clientY); spot.style.setProperty('--mx', ev.clientX + 'px'); spot.style.setProperty('--my', ev.clientY + 'px'); spot.classList.add('is-active'); }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); spot.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));
    addEventListener('pageshow', (ev) => { if (ev.persisted) { $('pageCurtain').classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });

    cargar();
})();

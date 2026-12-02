/* LIBREX — Mis compras (parte visual). La conexión con el resto del proyecto está en CMP_CONFIG y en "datos". */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vinculará el resto del proyecto) =====
    const CMP_CONFIG = {
        inicio: 'inicio.html',                                // botón "Volver al inicio"
        acceso: 'auth.html',                                  // sin sesión vuelve al acceso
        sesionKey: 'librex_sesion',                           // misma clave que guarda js/auth.js
        mercado: 'mercado.html',                              // botón "Explorar Mercado"
        producto: (c) => 'mercado.html#producto-' + encodeURIComponent(c.productoId),   // la ficha vive en Mercado (solo si sigue activa)
        mensajes: (c) => 'mensajes.html?compra=' + c.id,      // conversación ligada a la compra
        moneda: 'Bs'
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    let sesion = null;
    try { sesion = localStorage.getItem(CMP_CONFIG.sesionKey); } catch { }
    if (!sesion) { location.replace(CMP_CONFIG.acceso); return; }

    // ===== DATOS: único punto que se cambiará por el servidor =====
    // MODO_DEMO muestra ejemplos solo para ver el diseño. Con servidor: false y completar obtener(), cancelar() y confirmar().
    const MODO_DEMO = true;
    const dia = 864e5, ahora = Date.now();
    let demo = MODO_DEMO ? [
        { id: 12, codigo: 'C-0012', productoId: 4, nombre: 'Laptop Lenovo IdeaPad 3', descripcion: 'Ryzen 5, 8 GB RAM, SSD 256 GB.', categoria: 'Computadoras y accesorios', estadoProducto: 'Como nuevo', precio: 3100, vendedor: 'maria.c', ubicacion: 'Cochabamba', publicacion: 'activa', estado: 'pendiente', registro: ahora - 1 * dia, actualizado: ahora - 1 * dia,
          historial: [{ f: ahora - 1 * dia, t: 'Compra registrada', u: 'Tú' }] },
        { id: 11, codigo: 'C-0011', productoId: 7, nombre: 'Juego de herramientas 120 piezas', descripcion: 'Maletín rígido, llaves y dados.', categoria: 'Herramientas y materiales', estadoProducto: 'Nuevo', precio: 380, vendedor: 'ferreteria.sol', ubicacion: 'Vinto', publicacion: 'activa', estado: 'proceso', metodo: 'Recogida en persona', observaciones: 'Entrega el sábado por la mañana.', registro: ahora - 4 * dia, actualizado: ahora - 2 * dia,
          historial: [{ f: ahora - 4 * dia, t: 'Compra registrada', u: 'Tú' }, { f: ahora - 3 * dia, t: 'El vendedor confirmó la operación', u: 'ferreteria.sol' }, { f: ahora - 2 * dia, t: 'Acuerdo de entrega coordinado', u: 'Tú' }] },
        { id: 9, codigo: 'C-0009', productoId: 3, nombre: 'Celular Samsung Galaxy A14', descripcion: '128 GB, con cargador y funda.', categoria: 'Celulares y tablets', estadoProducto: 'Usado', precio: 1050, vendedor: 'jorge_v', ubicacion: 'Quillacollo', publicacion: 'retirada', estado: 'completada', registro: ahora - 20 * dia, actualizado: ahora - 15 * dia,
          historial: [{ f: ahora - 20 * dia, t: 'Compra registrada', u: 'Tú' }, { f: ahora - 19 * dia, t: 'El vendedor confirmó la operación', u: 'jorge_v' }, { f: ahora - 15 * dia, t: 'Compra completada por ambas partes', u: 'Sistema' }] },
        { id: 6, codigo: 'C-0006', productoId: 9, nombre: 'Bicicleta montañera aro 26', descripcion: '21 velocidades, frenos de disco.', categoria: 'Deportes', estadoProducto: 'Usado', precio: 900, vendedor: 'carlos.m', ubicacion: 'Sacaba', publicacion: 'activa', estado: 'cancelada', motivo: 'No llegamos a un acuerdo de entrega.', registro: ahora - 40 * dia, actualizado: ahora - 38 * dia,
          historial: [{ f: ahora - 40 * dia, t: 'Compra registrada', u: 'Tú' }, { f: ahora - 38 * dia, t: 'Compra cancelada', u: 'Tú', o: 'No llegamos a un acuerdo de entrega.' }] }
    ] : [];
    const datos = {
        async obtener() { return demo.map((c) => ({ ...c, historial: c.historial.slice() })); },
        async cancelar(id, motivo) {
            const c = demo.find((x) => x.id === id); c.estado = 'cancelada'; c.motivo = motivo; c.actualizado = Date.now();
            c.historial.push({ f: Date.now(), t: 'Compra cancelada', u: 'Tú', o: motivo });
        },
        async confirmar(id) {
            const c = demo.find((x) => x.id === id); c.confirmaComprador = true; c.actualizado = Date.now();
            c.historial.push({ f: Date.now(), t: 'Confirmaste que la compra se completó', u: 'Tú' });
        }
    };

    // ===== Utilidades =====
    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const bs = (n) => n == null ? 'Sin precio registrado' : CMP_CONFIG.moneda + ' ' + Number(n).toLocaleString('es-BO');
    const fecha = (f) => new Date(f).toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' });
    const fechaHora = (f) => fecha(f) + ', ' + new Date(f).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const ESTADOS = { pendiente: 'Pendiente de confirmación', proceso: 'En proceso', completada: 'Completada', cancelada: 'Cancelada' };
    const TABS = [['todas', 'Todas'], ['pendiente', 'Pendientes de confirmación'], ['proceso', 'En proceso'], ['completada', 'Completadas'], ['cancelada', 'Canceladas']];
    const CAJA = '<svg class="ico" viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>';
    const aviso = (c) => c.estado === 'pendiente' ? 'Falta la confirmación del vendedor.' : c.estado === 'proceso' && c.confirmaComprador ? 'Confirmaste la entrega. Falta la confirmación del vendedor.' : '';

    // ===== Estado =====
    const e = { todas: [], tab: 'todas', texto: '', cat: '', dias: 0, orden: 'rec', cargando: true, error: false, abierta: null };
    function visibles() {
        const q = norm(e.texto.trim()), lim = e.dias ? Date.now() - e.dias * dia : 0;
        const ord = { rec: (a, b) => b.registro - a.registro, ant: (a, b) => a.registro - b.registro, act: (a, b) => b.actualizado - a.actualizado }[e.orden];
        return e.todas.filter((c) => (e.tab === 'todas' || c.estado === e.tab) && (!e.cat || c.categoria === e.cat) && c.registro >= lim &&
            (!q || norm([c.nombre, c.vendedor, c.codigo].join(' ')).includes(q))).sort(ord);
    }

    // ===== Dibujo =====
    const lista = $('cmpLista');
    function vacio(t, p, boton) { return `<div class="cmp-estado-vacio"><div class="cmp-icono" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg></div><h2>${t}</h2><p>${p}</p>${boton || ''}</div>`; }
    function pasos(c) {
        const n = c.estado === 'completada' ? 3 : c.estado === 'proceso' ? 2 : 1;
        return `<div class="cmp-pasos" aria-hidden="true"><span class="cmp-paso on"></span><i class="${n > 1 ? 'on' : ''}"></i><span class="cmp-paso ${n > 1 ? 'on' : ''}"></span><i class="${n > 2 ? 'on' : ''}"></i><span class="cmp-paso ${n > 2 ? 'on' : ''}"></span></div>`;
    }
    function fila(c, k) {
        const av = aviso(c);
        return `<article class="cmp-fila ${c.estado}" data-id="${c.id}" style="--k:${Math.min(k, 10)}">
          <div class="cmp-img">${c.imagen ? `<img src="${esc(c.imagen)}" alt="" loading="lazy">` : CAJA}</div>
          <div class="cmp-info">
            <h3 class="cmp-nombre">${esc(c.nombre)}</h3><div class="cmp-precio">${bs(c.precio)}</div>
            <div class="cmp-meta"><span><code>${esc(c.codigo)}</code></span><span>@${esc(c.vendedor)}</span>${c.ubicacion ? `<span>${esc(c.ubicacion)}</span>` : ''}<span>Registrada el ${fecha(c.registro)}</span><span>Actualizada el ${fecha(c.actualizado)}</span></div>
            ${av ? `<div class="cmp-aviso">${av}</div>` : ''}</div>
          <div class="cmp-lado"><span class="cmp-estado">${ESTADOS[c.estado]}</span>${pasos(c)}</div>
          <div class="cmp-acc">
            <button type="button" class="cmp-btn cmp-prim" data-a="detalle">Ver detalles</button>
            <button type="button" class="cmp-btn" data-a="estado">Consultar estado</button>
            <button type="button" class="cmp-btn" data-a="contactar">Contactar vendedor</button>
            ${c.publicacion === 'activa' ? '<button type="button" class="cmp-btn" data-a="producto">Ver producto</button>' : ''}
          </div></article>`;
    }
    function cabecera() {
        const t = e.todas, n = (s) => t.filter((c) => c.estado === s).length;
        $('cmpCifras').innerHTML = `<span class="cmp-cifra"><b>${t.length}</b>registradas</span><span class="cmp-cifra proc"><b>${n('proceso')}</b>en proceso</span><span class="cmp-cifra ok"><b>${n('completada')}</b>completadas</span><span class="cmp-cifra mal"><b>${n('cancelada')}</b>canceladas</span>`;
        $('cmpTabs').innerHTML = TABS.map(([k, nom]) => `<button type="button" role="tab" class="cmp-tab${e.tab === k ? ' is-active' : ''}" data-t="${k}" aria-selected="${e.tab === k}">${nom}<b>${k === 'todas' ? t.length : n(k)}</b></button>`).join('');
        const cats = [...new Set(t.map((c) => c.categoria))].sort((a, b) => a.localeCompare(b, 'es'));
        $('cmpCat').innerHTML = '<option value="">Todas las categorías</option>' + cats.map((c) => `<option value="${esc(c)}"${e.cat === c ? ' selected' : ''}>${esc(c)}</option>`).join('');
    }
    function pintar() {
        if (e.cargando) { lista.innerHTML = '<div class="cmp-sk"></div>'.repeat(4); return; }
        if (e.error) { lista.innerHTML = vacio('No pudimos cargar tus compras', 'Revisa tu conexión e inténtalo de nuevo.', '<button type="button" class="cmp-btn cmp-prim" data-a="reintentar">Volver a intentar</button>'); return; }
        cabecera();
        if (!e.todas.length) { lista.innerHTML = vacio('Todavía no tienes compras registradas.', 'Cuando registres una compra mediante LIBREX, podrás consultar aquí su información y seguimiento.', `<a class="cmp-btn cmp-prim" href="${CMP_CONFIG.mercado}">Explorar Mercado</a>`); return; }
        const v = visibles();
        lista.innerHTML = v.length ? v.map(fila).join('') : vacio('No encontramos compras.', 'Prueba con otros términos o modifica los filtros.', '<button type="button" class="cmp-btn" data-a="reset">Restablecer filtros</button>');
    }

    // ===== Detalle lateral =====
    let foco = null;
    const colorDe = { pendiente: 'var(--cmp-pend)', proceso: 'var(--cyan-glow)', completada: 'var(--cmp-ok)', cancelada: 'var(--cmp-mal)' };
    function dato(a, b) { return b ? `<div class="cmp-fila-dato"><span>${a}</span><b>${esc(b)}</b></div>` : ''; }
    function abrir(c, irAHistorial) {
        foco = document.activeElement; e.abierta = c.id;
        const av = aviso(c), puedeCancelar = c.estado === 'pendiente' || c.estado === 'proceso', puedeConfirmar = c.estado === 'proceso' && !c.confirmaComprador;
        $('cmpDetalle').innerHTML = `
          <div class="cmp-det-head"><h2 id="cmpDetT">${esc(c.codigo)}</h2><button type="button" class="cmp-cerrar" data-a="cerrar" aria-label="Cerrar">×</button></div>
          <div style="margin-top:.7rem"><span class="cmp-estado" style="--c:${colorDe[c.estado]}">${ESTADOS[c.estado]}</span></div>
          ${av ? `<p class="cmp-aviso" style="margin-top:.5rem">${av}</p>` : ''}
          <section class="cmp-bloque"><h3>Producto</h3>
            <div class="cmp-prod"><div class="cmp-img">${c.imagen ? `<img src="${esc(c.imagen)}" alt="">` : CAJA}</div>
              <div><b>${esc(c.nombre)}</b><div class="cmp-precio">${bs(c.precio)}</div></div></div>
            ${c.descripcion ? `<p class="cmp-desc">${esc(c.descripcion)}</p>` : ''}${dato('Categoría', c.categoria)}${dato('Estado del producto', c.estadoProducto)}
            ${c.publicacion !== 'activa' ? '<p class="cmp-aviso">La publicación original ya no está disponible.</p>' : ''}</section>
          <section class="cmp-bloque"><h3>Vendedor</h3>${dato('Usuario', '@' + c.vendedor)}${dato('Ubicación', c.ubicacion)}</section>
          <section class="cmp-bloque"><h3>Operación</h3>${dato('Identificador', c.codigo)}${dato('Registrada', fechaHora(c.registro))}${dato('Última actualización', fechaHora(c.actualizado))}${dato('Coordinación', c.metodo)}${dato('Acuerdos', c.observaciones)}${dato('Motivo de cancelación', c.motivo)}</section>
          <section class="cmp-bloque" id="cmpHist"><h3>Historial de seguimiento</h3><ul class="cmp-linea">
            ${c.historial.slice().sort((a, b) => b.f - a.f).map((h) => `<li style="--c:${colorDe[c.estado]}">${esc(h.t)}${h.o ? `<em>${esc(h.o)}</em>` : ''}<small>${fechaHora(h.f)} · ${esc(h.u)}</small></li>`).join('')}</ul></section>
          <div class="cmp-det-acc">
            <button type="button" class="cmp-btn cmp-prim" data-a="contactar">Contactar vendedor</button>
            ${c.publicacion === 'activa' ? '<button type="button" class="cmp-btn" data-a="producto">Ver producto</button>' : ''}
            ${puedeConfirmar ? '<button type="button" class="cmp-btn" data-a="completar">Confirmar que se completó</button>' : ''}
            ${puedeCancelar ? '<button type="button" class="cmp-btn cmp-mal" data-a="cancelar">Cancelar compra</button>' : ''}</div>`;
        $('cmpVelo').hidden = false; $('cmpDetalle').hidden = false;
        $('cmpDetalle').querySelector('.cmp-cerrar').focus();
        if (irAHistorial) $('cmpHist').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function cerrarDetalle() { $('cmpDetalle').hidden = true; $('cmpVelo').hidden = true; e.abierta = null; if (foco) foco.focus(); }

    // ===== Aviso y confirmaciones =====
    let tAviso, accion = null;
    function toast(t) { const el = $('cmpToast'); el.textContent = t; el.classList.add('is-visible'); clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove('is-visible'), 2800); }
    function modal(titulo, texto, boton, conMotivo, fn) {
        accion = fn; $('cmpModalT').textContent = titulo; $('cmpModalP').textContent = texto; $('cmpSi').textContent = boton;
        $('cmpMotivo').hidden = !conMotivo; $('cmpMotivo').value = ''; $('cmpModalE').textContent = '';
        $('cmpModal').hidden = false; (conMotivo ? $('cmpMotivo') : $('cmpNo')).focus();
    }
    const cerrarModal = () => { $('cmpModal').hidden = true; accion = null; };
    async function refrescar(id) { e.todas = await datos.obtener(); pintar(); const c = e.todas.find((x) => x.id === id); if (c && !$('cmpDetalle').hidden) abrir(c); }
    async function ejecutar() {
        if (!accion) return;
        const motivo = $('cmpMotivo').value.trim();
        if (!$('cmpMotivo').hidden && motivo.length < 3) { $('cmpModalE').textContent = 'Escribe el motivo de la cancelación.'; $('cmpMotivo').focus(); return; }
        const fn = accion; cerrarModal();
        try { await fn(motivo); } catch { toast('No se pudo completar la acción. Inténtalo de nuevo.'); }
    }
    function irA(url, el) {
        const r = el.getBoundingClientRect(), c = $('pageCurtain');
        document.body.classList.add('is-leaving'); c.style.setProperty('--cx', r.left + r.width / 2 + 'px'); c.style.setProperty('--cy', r.top + r.height / 2 + 'px'); c.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
    async function cargar() {
        e.cargando = true; e.error = false; pintar();
        try { e.todas = await datos.obtener(); } catch { e.error = true; }
        e.cargando = false; pintar();
    }

    // ===== Eventos =====
    function manejar(ev) {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, fila = b.closest('.cmp-fila'), id = fila ? Number(fila.dataset.id) : e.abierta, c = e.todas.find((x) => x.id === id);
        if (a === 'detalle' && c) abrir(c); else if (a === 'estado' && c) abrir(c, true);
        else if (a === 'contactar' && c) irA(CMP_CONFIG.mensajes(c), b);
        else if (a === 'producto' && c && c.publicacion === 'activa') irA(CMP_CONFIG.producto(c), b);
        else if (a === 'cerrar') cerrarDetalle();
        else if (a === 'reintentar') cargar();
        else if (a === 'reset') reset();
        else if (a === 'cancelar' && c) modal('¿Cancelar esta compra?', c.estado === 'proceso' ? 'La operación ya está en proceso. Se guardará el motivo y quedará en tu historial.' : 'Se guardará el motivo y quedará en tu historial.', 'Cancelar compra', true,
            async (m) => { await datos.cancelar(c.id, m); toast('Compra cancelada'); await refrescar(c.id); });
        else if (a === 'completar' && c) modal('¿Confirmar que se completó?', 'La compra pasará a Completada cuando el vendedor también lo confirme.', 'Confirmar', false,
            async () => { await datos.confirmar(c.id); toast('Confirmación registrada'); await refrescar(c.id); });
    }
    lista.addEventListener('click', manejar); $('cmpDetalle').addEventListener('click', manejar);
    $('cmpTabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-t]'); if (b) { e.tab = b.dataset.t; pintar(); } });
    $('cmpBuscar').addEventListener('input', (ev) => { e.texto = ev.target.value; pintar(); });
    $('cmpCat').addEventListener('change', (ev) => { e.cat = ev.target.value; pintar(); });
    $('cmpFecha').addEventListener('change', (ev) => { e.dias = Number(ev.target.value); pintar(); });
    $('cmpOrden').addEventListener('change', (ev) => { e.orden = ev.target.value; pintar(); });
    function reset() { Object.assign(e, { tab: 'todas', texto: '', cat: '', dias: 0, orden: 'rec' }); $('cmpBuscar').value = ''; $('cmpFecha').value = '0'; $('cmpOrden').value = 'rec'; pintar(); }
    $('cmpReset').addEventListener('click', reset);
    $('cmpFiltrosBtn').addEventListener('click', () => { const ab = $('cmpPanel').classList.toggle('is-abierto'); $('cmpFiltrosBtn').setAttribute('aria-expanded', String(ab)); });
    $('cmpVelo').addEventListener('click', cerrarDetalle);
    $('cmpNo').addEventListener('click', cerrarModal); $('cmpSi').addEventListener('click', ejecutar);
    $('cmpModal').addEventListener('click', (ev) => { if (ev.target === $('cmpModal')) cerrarModal(); });
    $('cmpVolver').addEventListener('click', (ev) => irA(CMP_CONFIG.inicio, ev.currentTarget));
    addEventListener('keydown', (ev) => { if (ev.key !== 'Escape') return; if (!$('cmpModal').hidden) cerrarModal(); else if (!$('cmpDetalle').hidden) cerrarDetalle(); });

    // Puntero: foco de luz y red de nodos (igual que el resto de LIBREX)
    const spot = $('cursorSpotlight');
    addEventListener('mousemove', (ev) => { NexoRed.puntero(ev.clientX, ev.clientY); spot.style.setProperty('--mx', ev.clientX + 'px'); spot.style.setProperty('--my', ev.clientY + 'px'); spot.classList.add('is-active'); }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); spot.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));
    addEventListener('pageshow', (ev) => { if (ev.persisted) { $('pageCurtain').classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });

    cargar();
})();

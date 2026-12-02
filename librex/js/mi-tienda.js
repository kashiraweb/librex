/* LIBREX — Mi tienda (parte visual). La conexión con el resto del proyecto está en TND_CONFIG y en "datos". */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vinculará el resto del proyecto) =====
    const TND_CONFIG = {
        inicio: 'inicio.html',                                   // botón "Volver al inicio"
        acceso: 'auth.html',                                     // sin sesión vuelve al acceso
        sesionKey: 'librex_sesion',                              // misma clave que guarda js/auth.js
        publicar: 'publicar.html',                               // módulo Publicar producto
        editar: (p) => '',                                       // el mismo formulario en modo edición. Ej.: 'publicar.html?editar=' + p.id
        mercado: (p) => 'mercado.html#producto-' + encodeURIComponent(p.id),   // la ficha vive en Mercado
        mensajes: (c) => 'mensajes.html?consulta=' + c.id,       // conversación existente de la consulta
        mensajesVenta: (v) => 'mensajes.html?compra=' + v.id,    // conversación ligada a la operación
        moneda: 'Bs',
        maxImagenMB: 2
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    let sesion = null;
    try { sesion = localStorage.getItem(TND_CONFIG.sesionKey); } catch { }
    if (!sesion) { location.replace(TND_CONFIG.acceso); return; }

    // ===== DATOS: único punto que se cambiará por el servidor =====
    // MODO_DEMO muestra ejemplos solo para ver el diseño. Con servidor: false y completar los métodos de "datos".
    // "vistas" solo se muestra si el servidor lo envía (si no existe registro real de visualizaciones, se omite la columna).
    const MODO_DEMO = true;
    const dia = 864e5, ahora = Date.now();
    let demo = MODO_DEMO ? {
        tienda: { nombre: 'Tecno Quillacollo', usuario: 'carlos.m', descripcion: 'Tecnología, accesorios y herramientas de segunda mano revisados antes de entregar.', ubicacion: 'Quillacollo, Cochabamba', desde: ahora - 400 * dia },
        publicaciones: [
            { id: 1, nombre: 'Laptop Lenovo IdeaPad 3', precio: 3200, categoria: 'Computadoras y accesorios', estadoProducto: 'Como nuevo', estado: 'activa', fecha: ahora - 3 * dia, consultas: 4 },
            { id: 2, nombre: 'Celular Samsung Galaxy A14', precio: 1100, categoria: 'Celulares y tablets', estadoProducto: 'Usado', estado: 'activa', fecha: ahora - 8 * dia, consultas: 2 },
            { id: 3, nombre: 'Juego de herramientas 120 piezas', precio: 380, categoria: 'Herramientas y materiales', estadoProducto: 'Nuevo', estado: 'pausada', fecha: ahora - 15 * dia, consultas: 1 },
            { id: 4, nombre: 'Bicicleta montañera aro 26', precio: 950, categoria: 'Deportes', estadoProducto: 'Usado', estado: 'vendida', fecha: ahora - 40 * dia, consultas: 3 },
            { id: 5, nombre: 'Licuadora Oster 600 W', precio: 210, categoria: 'Electrodomésticos', estadoProducto: 'Para reparar', estado: 'activa', fecha: ahora - 22 * dia, consultas: 0 }
        ],
        consultas: [
            { id: 1, comprador: 'maria.c', producto: 'Laptop Lenovo IdeaPad 3', ultimo: '¿Aceptas 3000 Bs?', fecha: ahora - 0.2 * dia, noLeidos: 2 },
            { id: 2, comprador: 'jorge_v', producto: 'Celular Samsung Galaxy A14', ultimo: '¿Tiene factura?', fecha: ahora - 2 * dia, noLeidos: 0 },
            { id: 3, comprador: 'ana_t', producto: 'Laptop Lenovo IdeaPad 3', ultimo: 'Gracias, lo pienso.', fecha: ahora - 5 * dia, noLeidos: 0 },
            { id: 4, comprador: 'luis.p', producto: 'Bicicleta montañera aro 26', ultimo: 'Quedamos el sábado.', fecha: ahora - 41 * dia, noLeidos: 0 }
        ],
        ventas: [
            { id: 12, codigo: 'C-0012', producto: 'Laptop Lenovo IdeaPad 3', comprador: 'maria.c', precio: 3100, estado: 'pendiente', fecha: ahora - 0.5 * dia },
            { id: 11, codigo: 'C-0011', producto: 'Juego de herramientas 120 piezas', comprador: 'ferreteria.sol', precio: 380, estado: 'proceso', fecha: ahora - 4 * dia },
            { id: 6, codigo: 'C-0006', producto: 'Bicicleta montañera aro 26', comprador: 'luis.p', precio: 900, estado: 'completada', fecha: ahora - 38 * dia }
        ]
    } : { tienda: { nombre: '', usuario: '', descripcion: '', ubicacion: '' }, publicaciones: [], consultas: [], ventas: [] };
    const datos = {
        async obtener() { return JSON.parse(JSON.stringify(demo)); },
        async cambiarEstado(id, estado) { demo.publicaciones.find((p) => p.id === id).estado = estado; },
        async eliminar(id) { demo.publicaciones = demo.publicaciones.filter((p) => p.id !== id); },
        async guardarTienda(t) { Object.assign(demo.tienda, t); },
        async responderVenta(id, aceptar, motivo) { const v = demo.ventas.find((x) => x.id === id); v.estado = aceptar ? 'proceso' : 'cancelada'; if (!aceptar) v.motivo = motivo; }
    };

    // ===== Utilidades =====
    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const bs = (n) => TND_CONFIG.moneda + ' ' + Number(n).toLocaleString('es-BO');
    const fecha = (f) => new Date(f).toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' });
    const hace = (f) => { const d = (Date.now() - f) / dia; return d < 1 ? 'Hoy' : d < 2 ? 'Ayer' : d < 30 ? `Hace ${Math.floor(d)} días` : fecha(f); };
    const ini = (t) => esc((t || '?').trim()[0]?.toUpperCase() || '?');
    const ET = { activa: 'Activa', pausada: 'Pausada', vendida: 'Vendida', pendiente: 'Pendiente de revisión' };
    const EV = { pendiente: 'Pendientes de confirmación', proceso: 'En proceso', completada: 'Completadas', cancelada: 'Canceladas' };
    const I = {
        caja: '<svg class="ico" viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>',
        pin: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
        cal: '<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
        lupa: '<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
        mas: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
        ojo: '<svg class="ico" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
        edit: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
        mas3: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg>'
    };

    // ===== Estado =====
    const e = { d: null, tab: 'resumen', cargando: true, error: false, publico: false, menu: null,
        pf: 'todas', pq: '', po: 'rec', cf: 'todas', periodo: 30, preview: {} };
    const cuenta = (s) => e.d.publicaciones.filter((p) => p.estado === s).length;
    const ventasN = (s) => e.d.ventas.filter((v) => v.estado === s).length;
    const sinLeer = () => e.d.consultas.reduce((n, c) => n + (c.noLeidos || 0), 0);

    // ===== Dibujo: cabecera, indicadores, pestañas =====
    function vacio(t, p, b) { return `<div class="tnd-vacio"><h2>${t}</h2><p>${p}</p>${b || ''}</div>`; }
    function cabecera() {
        const t = e.d.tienda, img = e.preview.avatar;
        $('tndCabecera').className = 'tnd-cabecera tnd-glass';
        $('tndCabecera').innerHTML = `<div class="tnd-portada"${e.preview.portada ? ` style="background-image:url('${e.preview.portada}')"` : ''}></div>
          <div class="tnd-ficha"><div class="tnd-avatar">${img ? `<img src="${img}" alt="">` : ini(t.nombre || t.usuario)}</div>
            <div class="tnd-datos"><h1>${esc(t.nombre || t.usuario)}</h1><div class="usuario">@${esc(t.usuario)}</div>
              ${t.descripcion ? `<p class="desc">${esc(t.descripcion)}</p>` : e.publico ? '' : '<p class="desc vacia">Aún no has agregado una descripción de tu tienda.</p>'}
              <div class="tnd-meta">${t.ubicacion ? `<span>${I.pin}${esc(t.ubicacion)}</span>` : ''}${t.desde ? `<span>${I.cal}En LIBREX desde ${fecha(t.desde)}</span>` : ''}<span>${I.caja}${cuenta('activa')} publicaciones activas</span></div></div>
            ${e.publico ? '' : `<div class="tnd-acciones"><button type="button" class="tnd-btn tnd-prim" data-a="publicar">${I.mas}Publicar producto</button><button type="button" class="tnd-btn" data-a="editar-tienda">${I.edit}Editar tienda</button><button type="button" class="tnd-btn" data-a="ver-publico">${I.ojo}Ver como visitante</button></div>`}</div>`;
    }
    function indicadores() {
        const p = e.d.publicaciones, s = [['cuenta', cuenta('activa'), 'Publicaciones activas', 'ok'], ['p', cuenta('pausada'), 'Productos pausados', 'pend'], ['v', cuenta('vendida'), 'Marcados como vendidos', 'cian'],
            ['t', p.length, 'Total de publicaciones', ''], ['c', e.d.consultas.length, 'Consultas recibidas', 'cian'], ['vc', ventasN('completada'), 'Ventas completadas', 'ok']];
        $('tndStats').innerHTML = s.map(([, n, l, c], k) => `<div class="tnd-stat tnd-glass ${c}" style="--k:${k}"><b>${n}</b><span>${l}</span></div>`).join('');
    }
    function pestanas() {
        const T = [['resumen', 'Resumen'], ['publicaciones', 'Mis publicaciones', e.d.publicaciones.length], ['consultas', 'Consultas', sinLeer()], ['ventas', 'Ventas', ventasN('pendiente')], ['tienda', 'Información de la tienda']];
        $('tndTabs').innerHTML = T.map(([k, n, c]) => `<button type="button" role="tab" class="tnd-tab${e.tab === k ? ' is-active' : ''}" data-t="${k}" aria-selected="${e.tab === k}">${n}${c ? `<b>${c}</b>` : ''}</button>`).join('');
    }

    // ===== Resumen y estadísticas =====
    function filaPub(p, k, vis) {
        const abierto = e.menu === p.id, est = p.estado;
        return `<article class="tnd-pub tnd-glass${vis ? '' : ' sinvis'}" data-id="${p.id}" style="--k:${Math.min(k, 10)}">
          <div class="tnd-mini">${p.imagen ? `<img src="${esc(p.imagen)}" alt="" loading="lazy">` : I.caja}</div>
          <div class="nom"><b>${esc(p.nombre)}</b><small>${esc(p.categoria)} · ${esc(p.estadoProducto)}</small></div>
          <div class="precio">${bs(p.precio)}</div><div class="est"><span class="tnd-estado ${est}">${ET[est]}</span></div><div class="fecha">${fecha(p.fecha)}</div>
          ${vis ? `<div class="num" title="Visualizaciones">${p.vistas ?? 0}</div>` : ''}
          <div class="kb"><button type="button" class="tnd-kebab" data-a="menu" aria-label="Acciones de ${esc(p.nombre)}" aria-expanded="${abierto}">${I.mas3}</button></div>
          ${abierto ? `<div class="tnd-menu" role="menu">
            <button type="button" role="menuitem" data-a="editar">Editar producto</button>
            ${est === 'activa' ? '<button type="button" role="menuitem" data-a="ver-mercado">Ver en Mercado</button>' : ''}
            ${est === 'activa' ? '<button type="button" role="menuitem" data-a="pausar">Pausar publicación</button>' : ''}
            ${est === 'pausada' ? '<button type="button" role="menuitem" data-a="reactivar">Reactivar publicación</button>' : ''}
            ${est === 'activa' || est === 'pausada' ? '<button type="button" role="menuitem" data-a="vendido">Marcar como vendido</button>' : ''}
            <button type="button" role="menuitem" class="peligro" data-a="eliminar">Eliminar publicación</button></div>` : ''}</article>`;
    }
    function consItem(c, k) {
        return `<button type="button" class="tnd-cons tnd-glass${c.noLeidos ? ' sinleer' : ''}" data-a="abrir-consulta" data-id="${c.id}" style="--k:${Math.min(k, 10)}">
          <span class="av">${c.avatar ? `<img src="${esc(c.avatar)}" alt="">` : ini(c.comprador)}</span>
          <span class="tx"><b>@${esc(c.comprador)}</b><div class="prod">${esc(c.producto)}</div><div class="ult">${esc(c.ultimo)}</div></span>
          <span class="lado"><span>${hace(c.fecha)}</span>${c.noLeidos ? `<span class="nl">${c.noLeidos}</span>` : ''}</span></button>`;
    }
    function graficas() {
        const lim = e.periodo ? Date.now() - e.periodo * dia : 0, cs = e.d.consultas.filter((c) => c.fecha >= lim), P = e.d.publicaciones;
        if (e.d.consultas.length < 3 && P.length < 2) return vacio('Las estadísticas aparecerán pronto', 'Se mostrarán gráficas cuando tu tienda reúna suficiente actividad real: publicaciones, consultas y operaciones.');
        // línea: consultas por día (o por semana en periodos largos)
        const dias = e.periodo || Math.max(7, Math.ceil((Date.now() - Math.min(...e.d.consultas.map((c) => c.fecha), Date.now())) / dia)), paso = Math.ceil(dias / 30), n = Math.ceil(dias / paso);
        const cub = Array(n).fill(0); cs.forEach((c) => { const i = n - 1 - Math.floor((Date.now() - c.fecha) / dia / paso); if (i >= 0 && i < n) cub[i]++; });
        const max = Math.max(...cub, 1), W = 300, H = 110, pts = cub.map((v, i) => `${(i / Math.max(n - 1, 1)) * W},${H - (v / max) * (H - 10)}`).join(' ');
        const linea = cs.length ? `<svg viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="Consultas en el tiempo"><line class="eje" x1="0" y1="${H}" x2="${W}" y2="${H}"/><polyline points="${pts}" fill="none" stroke="#00E5FF" stroke-width="2" stroke-linejoin="round"/><text x="0" y="${H + 13}">Hace ${dias} días</text><text x="${W}" y="${H + 13}" text-anchor="end">Hoy</text><text x="0" y="9">Máx. ${max}</text></svg>` : '<p class="tnd-info-nota">No hay consultas en este periodo.</p>';
        // circular: estados
        const col = { activa: '#34D399', pausada: '#FBBF24', vendida: '#00E5FF', pendiente: '#FB7185' }, tot = P.length || 1; let off = 0;
        const arcos = Object.keys(ET).filter((s) => cuenta(s)).map((s) => { const l = cuenta(s) / tot * 100, a = `<circle r="15.9" cx="21" cy="21" fill="none" stroke="${col[s]}" stroke-width="6" stroke-dasharray="${l} ${100 - l}" stroke-dashoffset="${25 - off}"/>`; off += l; return a; }).join('');
        const dona = `<svg viewBox="0 0 42 42" width="130" style="margin:auto;display:block" role="img" aria-label="Estados de las publicaciones"><circle r="15.9" cx="21" cy="21" fill="none" stroke="rgba(0,229,255,.1)" stroke-width="6"/>${arcos}<text x="21" y="23" text-anchor="middle" style="fill:#fff;font-size:8px;font-weight:700">${P.length}</text></svg><div class="tnd-leyenda">${Object.keys(ET).filter((s) => cuenta(s)).map((s) => `<span><i style="background:${col[s]}"></i>${ET[s]}: ${cuenta(s)}</span>`).join('')}</div>`;
        // barras: más consultadas
        const top = P.filter((p) => p.consultas > 0).sort((a, b) => b.consultas - a.consultas).slice(0, 5), mx = top[0]?.consultas || 1;
        const barras = top.length ? top.map((p) => `<div class="tnd-barra"><span title="${esc(p.nombre)}">${esc(p.nombre)}</span><div class="rel"><i style="width:${p.consultas / mx * 100}%"></i></div><span>${p.consultas}</span></div>`).join('') : '<p class="tnd-info-nota">Aún no hay consultas por producto.</p>';
        return `<div class="tnd-graficas"><div class="tnd-bloque tnd-glass tnd-grafica"><h2>Consultas en el tiempo</h2>${linea}</div><div class="tnd-bloque tnd-glass tnd-grafica"><h2>Estado de publicaciones</h2>${dona}</div><div class="tnd-bloque tnd-glass"><h2>Más consultados</h2>${barras}</div></div>`;
    }
    function resumen() {
        const P = e.d.publicaciones.slice().sort((a, b) => b.fecha - a.fecha).slice(0, 3), C = e.d.consultas.slice().sort((a, b) => b.fecha - a.fecha).slice(0, 3), vis = P.some((p) => p.vistas != null);
        return `<div class="tnd-rejilla">
          <div class="tnd-bloque tnd-glass"><h2>Publicaciones recientes<button type="button" class="tnd-btn chico" data-t="publicaciones">Ver todas</button></h2>
            <div class="tnd-tabla">${P.length ? P.map((p, k) => filaPub(p, k, vis)).join('') : '<p class="tnd-info-nota">Todavía no has publicado productos.</p>'}</div></div>
          <div class="tnd-bloque tnd-glass"><h2>Consultas recientes<button type="button" class="tnd-btn chico" data-t="consultas">Ver todas</button></h2>
            <div class="tnd-bandeja">${C.length ? C.map(consItem).join('') : '<p class="tnd-info-nota">Todavía no tienes consultas.</p>'}</div>
            <h2 style="margin-top:.4rem">Accesos rápidos</h2><div class="tnd-atajos"><button type="button" class="tnd-btn tnd-prim chico" data-a="publicar">Publicar producto</button><button type="button" class="tnd-btn chico" data-t="ventas">Ver ventas</button><button type="button" class="tnd-btn chico" data-t="tienda">Editar tienda</button></div></div></div>
          <div class="tnd-herr" style="margin:1.2rem 0 .7rem"><h2 style="font:700 1.05rem var(--font-display);flex:1">Estadísticas</h2><select id="tndPeriodo" aria-label="Periodo">${[[7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días'], [0, 'Todo el tiempo']].map(([v, n]) => `<option value="${v}"${e.periodo === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>${graficas()}`;
    }

    // ===== Publicaciones =====
    function publicaciones() {
        const P = e.d.publicaciones, q = norm(e.pq.trim()), vis = P.some((p) => p.vistas != null);
        const ord = { rec: (a, b) => b.fecha - a.fecha, ant: (a, b) => a.fecha - b.fecha, may: (a, b) => b.precio - a.precio, men: (a, b) => a.precio - b.precio, vis: (a, b) => (b.vistas || 0) - (a.vistas || 0) }[e.po];
        const lista = P.filter((p) => (e.pf === 'todas' || p.estado === e.pf) && (!q || norm(p.nombre + ' ' + p.categoria).includes(q))).sort(ord);
        const F = ['todas', 'activa', 'pausada', 'vendida'].concat(cuenta('pendiente') ? ['pendiente'] : []), nF = { todas: 'Todas', activa: 'Activas', pausada: 'Pausadas', vendida: 'Vendidas', pendiente: 'Pendientes de revisión' };
        if (!P.length) return vacio('Tu tienda todavía está vacía.', 'Publica tu primer producto y comienza a mostrarlo a la comunidad de LIBREX.', `<button type="button" class="tnd-btn tnd-prim" data-a="publicar">${I.mas}Publicar producto</button>`);
        return `<div class="tnd-herr"><div class="buscar">${I.lupa}<input id="tndQ" type="search" placeholder="Buscar en mis publicaciones" value="${esc(e.pq)}" autocomplete="off"></div>
          <select id="tndOrd" aria-label="Ordenar">${[['rec', 'Más recientes'], ['ant', 'Más antiguas'], ['may', 'Mayor precio'], ['men', 'Menor precio']].concat(vis ? [['vis', 'Más visualizadas']] : []).map(([v, n]) => `<option value="${v}"${e.po === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
          <button type="button" class="tnd-btn tnd-prim" data-a="publicar">${I.mas}Publicar producto</button></div>
          <div class="tnd-chips" style="margin-bottom:.9rem">${F.map((f) => `<button type="button" class="tnd-chip${e.pf === f ? ' is-active' : ''}" data-f="${f}">${nF[f]}</button>`).join('')}</div>
          <div class="tnd-tabla"><div class="tnd-cab${vis ? '' : ' sinvis'}"><span></span><span>Producto</span><span>Precio</span><span>Estado</span><span>Publicada</span>${vis ? '<span>Vistas</span>' : ''}<span></span></div>
          ${lista.length ? lista.map((p, k) => filaPub(p, k, vis)).join('') : vacio('No encontramos publicaciones.', 'Prueba con otro nombre o cambia el filtro.')}</div>`;
    }

    // ===== Consultas, ventas, tienda =====
    function consultas() {
        const C = e.d.consultas, lim = Date.now() - 7 * dia;
        const L = C.filter((c) => e.cf === 'todas' || (e.cf === 'nl' ? c.noLeidos > 0 : c.fecha >= lim)).sort((a, b) => b.fecha - a.fecha);
        if (!C.length) return vacio('Todavía no tienes consultas.', 'Cuando otros usuarios se interesen por tus publicaciones, sus mensajes aparecerán aquí.');
        return `<div class="tnd-chips" style="margin-bottom:.9rem">${[['todas', 'Todas'], ['nl', 'No leídas'], ['rec', 'Recientes']].map(([k, n]) => `<button type="button" class="tnd-chip${e.cf === k ? ' is-active' : ''}" data-cf="${k}">${n}</button>`).join('')}</div>
          <div class="tnd-bandeja">${L.length ? L.map(consItem).join('') : vacio('No hay consultas con este filtro.', 'Cambia el filtro para ver el resto.')}</div>`;
    }
    function ventas() {
        const V = e.d.ventas;
        if (!V.length) return vacio('Aún no tienes operaciones registradas.', 'Aquí podrás consultar las operaciones comerciales que se registren en tu tienda.');
        return `<div class="tnd-columnas">${Object.keys(EV).map((s) => { const L = V.filter((v) => v.estado === s).sort((a, b) => b.fecha - a.fecha);
            return `<div class="tnd-col tnd-glass ${s}"><h3>${EV[s]}<b>${L.length}</b></h3>${L.map((v) => `<div class="tnd-venta ${s}" data-id="${v.id}"><b>${esc(v.producto)}</b><span class="p">${bs(v.precio)}</span><small>@${esc(v.comprador)} · ${esc(v.codigo)} · ${fecha(v.fecha)}</small>
              <div class="acc">${s === 'pendiente' ? '<button type="button" class="tnd-btn tnd-prim chico" data-a="aceptar-venta">Confirmar</button><button type="button" class="tnd-btn tnd-mal chico" data-a="rechazar-venta">Rechazar</button>' : ''}<button type="button" class="tnd-btn chico" data-a="chat-venta">Mensajes</button></div></div>`).join('') || '<p class="nada">Sin operaciones</p>'}</div>`; }).join('')}</div>`;
    }
    function tiendaForm() {
        const t = e.d.tienda;
        return `<form class="tnd-bloque tnd-glass tnd-form" id="tndForm" novalidate>
          <label class="tnd-campo"><span>Nombre de la tienda</span><input name="nombre" maxlength="60" value="${esc(t.nombre)}" placeholder="Si lo dejas vacío se muestra tu usuario"></label>
          <label class="tnd-campo"><span>Ubicación pública</span><input name="ubicacion" maxlength="80" value="${esc(t.ubicacion)}" placeholder="Ciudad o zona"><small>Solo ciudad o zona general, sin direcciones exactas.</small></label>
          <label class="tnd-campo ancho"><span>Descripción</span><textarea name="descripcion" maxlength="300" placeholder="Presenta tu tienda en pocas palabras">${esc(t.descripcion)}</textarea></label>
          <label class="tnd-campo"><span>Foto de la tienda</span><input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG o WebP, máximo ${TND_CONFIG.maxImagenMB} MB.</small></label>
          <label class="tnd-campo"><span>Portada</span><input type="file" name="portada" accept="image/png,image/jpeg,image/webp"><small>Imagen horizontal, máximo ${TND_CONFIG.maxImagenMB} MB.</small></label>
          <p class="tnd-err ancho" id="tndFormE" style="color:var(--tnd-mal);font-size:.8rem;min-height:1.1em"></p>
          <div class="ancho tnd-acciones"><button type="submit" class="tnd-btn tnd-prim">Guardar cambios</button><button type="button" class="tnd-btn" data-a="ver-publico">${I.ojo}Ver como visitante</button></div></form>`;
    }
    function publica() {
        const A = e.d.publicaciones.filter((p) => p.estado === 'activa').sort((a, b) => b.fecha - a.fecha);
        return A.length ? `<div class="tnd-publico-rejilla">${A.map((p) => `<article class="tnd-prod tnd-glass"><div class="tnd-mini">${p.imagen ? `<img src="${esc(p.imagen)}" alt="">` : I.caja}</div><div class="in"><b>${esc(p.nombre)}</b><span class="p">${bs(p.precio)}</span><small>${esc(p.categoria)} · ${esc(p.estadoProducto)}</small></div></article>`).join('')}</div>` : vacio('Esta tienda no tiene productos disponibles.', 'Cuando publiques productos activos, aparecerán aquí.');
    }

    function pintar() {
        const v = $('tndVista');
        if (e.cargando) { $('tndCabecera').innerHTML = ''; $('tndStats').innerHTML = ''; $('tndTabs').innerHTML = ''; v.innerHTML = '<div class="tnd-sk"></div>'.repeat(4); return; }
        if (e.error) { v.innerHTML = vacio('No pudimos cargar tu tienda', 'Revisa tu conexión e inténtalo de nuevo.', '<button type="button" class="tnd-btn tnd-prim" data-a="reintentar">Volver a intentar</button>'); return; }
        cabecera(); $('tndBarra').hidden = !e.publico; $('tndStats').hidden = $('tndTabs').hidden = e.publico;
        if (e.publico) { v.innerHTML = publica(); return; }
        indicadores(); pestanas();
        v.innerHTML = { resumen, publicaciones, consultas, ventas, tienda: tiendaForm }[e.tab]();
    }

    // ===== Avisos y confirmaciones =====
    let tT, accion = null, foco = null;
    function toast(t) { const el = $('tndToast'); el.textContent = t; el.classList.add('is-visible'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('is-visible'), 2800); }
    function modal(titulo, texto, boton, conMotivo, fn) {
        accion = fn; foco = document.activeElement; $('tndModalT').textContent = titulo; $('tndModalP').textContent = texto; $('tndSi').textContent = boton;
        $('tndMotivo').hidden = !conMotivo; $('tndMotivo').value = ''; $('tndModalE').textContent = ''; $('tndModal').hidden = false; (conMotivo ? $('tndMotivo') : $('tndNo')).focus();
    }
    const cerrarModal = () => { $('tndModal').hidden = true; accion = null; if (foco) foco.focus(); };
    async function ejecutar() {
        if (!accion) return; const m = $('tndMotivo').value.trim();
        if (!$('tndMotivo').hidden && m.length < 3) { $('tndModalE').textContent = 'Escribe el motivo.'; return; }
        const fn = accion; cerrarModal();
        try { await fn(m); } catch { toast('No se pudo completar la acción. Inténtalo de nuevo.'); }
    }
    async function recargar() { e.d = await datos.obtener(); pintar(); }
    function irA(url, el) {
        if (!url) { toast('Esta sección se vinculará pronto.'); return; }
        const r = el.getBoundingClientRect(), c = $('pageCurtain'); document.body.classList.add('is-leaving');
        c.style.setProperty('--cx', r.left + r.width / 2 + 'px'); c.style.setProperty('--cy', r.top + r.height / 2 + 'px'); c.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
    async function cargar() { e.cargando = true; e.error = false; pintar(); try { e.d = await datos.obtener(); } catch { e.error = true; } e.cargando = false; pintar(); }

    // ===== Eventos =====
    document.addEventListener('click', async (ev) => {
        if (!ev.target.closest('.tnd-menu, [data-a="menu"]') && e.menu) { e.menu = null; pintar(); }
        const t = ev.target.closest('[data-t]'); if (t) { e.tab = t.dataset.t; e.menu = null; pintar(); return; }
        const f = ev.target.closest('[data-f]'); if (f) { e.pf = f.dataset.f; pintar(); return; }
        const cf = ev.target.closest('[data-cf]'); if (cf) { e.cf = cf.dataset.cf; pintar(); return; }
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, fila = b.closest('[data-id]'), id = fila ? Number(fila.dataset.id) : null;
        const p = e.d?.publicaciones.find((x) => x.id === id), v = e.d?.ventas.find((x) => x.id === id), c = e.d?.consultas.find((x) => x.id === id);
        if (a === 'publicar') irA(TND_CONFIG.publicar, b);
        else if (a === 'editar-tienda') { e.tab = 'tienda'; pintar(); }
        else if (a === 'ver-publico') { e.publico = true; pintar(); scrollTo(0, 0); }
        else if (a === 'salir-publico') { e.publico = false; pintar(); }
        else if (a === 'reintentar') cargar();
        else if (a === 'menu') { e.menu = e.menu === id ? null : id; pintar(); }
        else if (a === 'editar' && p) irA(TND_CONFIG.editar(p), b);
        else if (a === 'ver-mercado' && p) irA(TND_CONFIG.mercado(p), b);
        else if (a === 'pausar' && p) { e.menu = null; await datos.cambiarEstado(p.id, 'pausada'); toast('Publicación pausada: ya no aparece en Mercado'); recargar(); }
        else if (a === 'reactivar' && p) { e.menu = null; await datos.cambiarEstado(p.id, 'activa'); toast('Publicación reactivada'); recargar(); }
        else if (a === 'vendido' && p) { e.menu = null; pintar(); modal('¿Confirmas que este producto ya fue vendido?', 'Dejará de mostrarse como disponible. No se completan automáticamente las compras relacionadas.', 'Sí, vendido', false, async () => { await datos.cambiarEstado(p.id, 'vendida'); toast('Marcado como vendido'); recargar(); }); }
        else if (a === 'eliminar' && p) { e.menu = null; pintar(); modal('¿Eliminar esta publicación?', 'Se retirará de LIBREX. El historial de operaciones relacionadas se conserva.', 'Eliminar', false, async () => { await datos.eliminar(p.id); toast('Publicación eliminada'); recargar(); }); }
        else if (a === 'abrir-consulta' && c) irA(TND_CONFIG.mensajes(c), b);
        else if (a === 'chat-venta' && v) irA(TND_CONFIG.mensajesVenta(v), b);
        else if (a === 'aceptar-venta' && v) modal('¿Confirmar esta operación?', 'La compra pasará a En proceso y el comprador lo verá en Mis compras.', 'Confirmar', false, async () => { await datos.responderVenta(v.id, true); toast('Operación confirmada'); recargar(); });
        else if (a === 'rechazar-venta' && v) modal('¿Rechazar esta operación?', 'Indica el motivo; quedará registrado en el historial.', 'Rechazar', true, async (m) => { await datos.responderVenta(v.id, false, m); toast('Operación rechazada'); recargar(); });
    });
    document.addEventListener('input', (ev) => { if (ev.target.id === 'tndQ') { e.pq = ev.target.value; const pos = ev.target.selectionStart; pintar(); const q = $('tndQ'); q.focus(); q.setSelectionRange(pos, pos); } });
    document.addEventListener('change', (ev) => {
        const id = ev.target.id;
        if (id === 'tndOrd') { e.po = ev.target.value; pintar(); } else if (id === 'tndPeriodo') { e.periodo = Number(ev.target.value); pintar(); }
        else if (ev.target.type === 'file' && ev.target.files[0]) {
            const f = ev.target.files[0], er = $('tndFormE');
            if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > TND_CONFIG.maxImagenMB * 1048576) { ev.target.value = ''; er.textContent = `Usa una imagen JPG, PNG o WebP de hasta ${TND_CONFIG.maxImagenMB} MB.`; return; }
            er.textContent = ''; e.preview[ev.target.name] = URL.createObjectURL(f); cabecera();   // vista previa; el servidor valida de nuevo al subir
        }
    });
    document.addEventListener('submit', async (ev) => {
        if (ev.target.id !== 'tndForm') return; ev.preventDefault();
        const d = new FormData(ev.target);
        try { await datos.guardarTienda({ nombre: String(d.get('nombre')).trim(), ubicacion: String(d.get('ubicacion')).trim(), descripcion: String(d.get('descripcion')).trim() }); toast('Información de la tienda guardada'); recargar(); }
        catch { $('tndFormE').textContent = 'No se pudo guardar. Inténtalo de nuevo.'; }
    });
    $('tndNo').addEventListener('click', cerrarModal); $('tndSi').addEventListener('click', ejecutar);
    $('tndModal').addEventListener('click', (ev) => { if (ev.target === $('tndModal')) cerrarModal(); });
    $('tndVolver').addEventListener('click', (ev) => irA(TND_CONFIG.inicio, ev.currentTarget));
    addEventListener('keydown', (ev) => { if (ev.key !== 'Escape') return; if (!$('tndModal').hidden) cerrarModal(); else if (e.menu) { e.menu = null; pintar(); } });

    // Puntero: foco de luz y red de nodos (igual que el resto de LIBREX)
    const spot = $('cursorSpotlight');
    addEventListener('mousemove', (ev) => { NexoRed.puntero(ev.clientX, ev.clientY); spot.style.setProperty('--mx', ev.clientX + 'px'); spot.style.setProperty('--my', ev.clientY + 'px'); spot.classList.add('is-active'); }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); spot.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));
    addEventListener('pageshow', (ev) => { if (ev.persisted) { $('pageCurtain').classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });

    cargar();
})();

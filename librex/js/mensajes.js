/* LIBREX — Mensajes: interfaz de dos paneles.
   Toda la comunicación con los datos pasa por el objeto `Datos` (más abajo):
   - MSG_CONFIG.demo = true  -> datos de ejemplo en memoria, solo para ver el diseño.
   - MSG_CONFIG.demo = false -> usa la API real (rutas en `ApiReal`).
   Para integrarlo con el resto del proyecto basta con cambiar `demo` y conectar esas rutas. */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vincula el resto del proyecto) =====
    const MSG_CONFIG = {
        demo: true,                 // ← poner en false cuando exista el servidor de mensajes
        api: '/api/mensajes',
        sondeoMs: 8000,             // actualización periódica (solo con API real)
        maxCaracteres: 2000,
        soportaSilencio: false,     // mostrar "Silenciar" solo si el servidor lo soporta
        acceso: 'auth.html',            // sin sesión vuelve al acceso
        sesionKey: 'librex_sesion',     // misma clave que guarda js/auth.js
        urlPerfil: null,                // aún no existe la pantalla de perfil: ej. (u) => 'perfil.html?u=' + encodeURIComponent(u)
        urlProducto: (id) => 'mercado.html#producto-' + encodeURIComponent(id),   // la ficha vive en Mercado
        motivosReporte: ['Spam o publicidad', 'Acoso o lenguaje ofensivo', 'Posible estafa o fraude', 'Contenido inapropiado', 'Otro motivo']
    };

    // Página protegida (modo local, sin servidor): sin sesión vuelve al acceso
    if (MSG_CONFIG.demo) {
        let sesion = null;
        try { sesion = localStorage.getItem(MSG_CONFIG.sesionKey); } catch { }
        if (!sesion) { location.replace(MSG_CONFIG.acceso); return; }
    }

    const $ = (id) => document.getElementById(id);
    const NS = 'http://www.w3.org/2000/svg';
    const app = $('msgApp');

    // ===== Utilidades =====
    function el(tag, cls, texto) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (texto !== undefined && texto !== null) e.textContent = texto;
        return e;
    }
    const ICONOS = {
        buscar: '<path d="m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        volver: '<path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
        puntos: '<path d="M12 6h.01M12 12h.01M12 18h.01" stroke-width="3"/>',
        enviar: '<path d="M5 12 3 4l18 8-18 8 2-8Zm0 0h8"/>',
        clip: '<path d="m21 12-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8-8"/>',
        archivar: '<path d="M3 7h18v3H3zM5 10v9h14v-9M10 14h4"/>',
        bandera: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
        bloquear: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
        usuario: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
        caja: '<path d="m3.5 7.5 8.5-4.5 8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12m0 0 8.5-4.5M12 12v9"/>',
        cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
        chat: '<path d="M21 12c0 4.4-4 8-9 8a9.9 9.9 0 0 1-4.3-.95L3 20l1.4-3.7C3.5 15 3 13.6 3 12c0-4.4 4-8 9-8s9 3.6 9 8Z"/>',
        campana: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9ZM10 20a2 2 0 0 0 4 0"/>',
        alerta: '<path d="M12 4 2.5 20h19L12 4ZM12 10v4.5M12 17.5h.01"/>'
    };
    function icono(nombre) {
        const s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 24 24');
        s.setAttribute('fill', 'none');
        s.setAttribute('stroke', 'currentColor');
        s.setAttribute('stroke-width', '1.9');
        s.setAttribute('stroke-linecap', 'round');
        s.setAttribute('stroke-linejoin', 'round');
        s.setAttribute('aria-hidden', 'true');
        s.classList.add('ico');
        s.innerHTML = ICONOS[nombre] || '';   // cadenas estáticas definidas arriba
        return s;
    }
    document.querySelectorAll('[data-ico]').forEach((e) => e.prepend(icono(e.dataset.ico)));

    const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const mismoDia = (a, b) => a.toDateString() === b.toDateString();
    const hora = (d) => d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false });
    function ayerDe(h) { const a = new Date(h); a.setDate(h.getDate() - 1); return a; }
    function etiquetaLista(d) {
        const h = new Date();
        if (mismoDia(d, h)) return hora(d);
        if (mismoDia(d, ayerDe(h))) return 'Ayer';
        return d.toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '');
    }
    function etiquetaDia(d) {
        const h = new Date();
        if (mismoDia(d, h)) return 'Hoy';
        if (mismoDia(d, ayerDe(h))) return 'Ayer';
        const opc = { day: 'numeric', month: 'long' };
        if (d.getFullYear() !== h.getFullYear()) opc.year = 'numeric';
        return d.toLocaleDateString('es', opc);
    }
    const precio = (n) => 'Bs ' + Number(n).toLocaleString('es', { maximumFractionDigits: 2 });
    function matiz(t) { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 60; return 185 + h; }   // rango azul–cian
    function iniciales(n) { const p = String(n || '?').trim().split(/\s+/); return ((p[0][0] || '') + (p[1] ? p[1][0] : '')).toUpperCase(); }

    function avatar(u, tam) {
        const a = el('div', 'avatar');
        if (tam) a.style.setProperty('--t', tam);
        a.style.setProperty('--h', matiz(u.username || u.nombre));
        if (u.avatar) { const i = el('img'); i.src = u.avatar; i.alt = ''; a.append(i); }
        else a.append(el('span', '', iniciales(u.nombre)));
        if (typeof u.enLinea === 'boolean') a.append(el('span', 'punto' + (u.enLinea ? ' on' : '')));   // solo si hay dato real
        return a;
    }
    function miniatura(p) {
        const t = el('span', 'thumb-mini');
        if (p.imagen) { const i = el('img'); i.src = p.imagen; i.alt = ''; i.addEventListener('error', () => i.replaceWith(icono('caja')), { once: true }); t.append(i); } else t.append(icono('caja'));
        return t;
    }

    let temporizadorAviso = null;
    function aviso(texto, tipo) {
        const t = $('msgToast');
        t.textContent = texto; t.dataset.type = tipo || 'info'; t.classList.add('is-visible');
        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => t.classList.remove('is-visible'), 3400);
    }

    // ===== Capa de datos =====
    // Forma de una conversación (resumen):
    // { id, usuario:{id,nombre,username,avatar?,ubicacion?,enLinea?}, producto:{id,nombre,precio,disponible,imagen?}|null,
    //   archivada, silenciada, bloqueado, noLeidos, ultimoMensaje:{texto,fecha,propio}|null, borrador? }
    // Forma de un mensaje: { id, texto, fecha (ISO), propio, estado: 'enviado'|'entregado'|'leido'|null }
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));

    const ApiReal = {
        async _(metodo, ruta, cuerpo) {
            let r;
            try {
                r = await fetch(MSG_CONFIG.api + ruta, {
                    method: metodo, credentials: 'same-origin',
                    headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
                    body: cuerpo ? JSON.stringify(cuerpo) : undefined
                });
            } catch { throw new Error('Sin conexión con el servidor.'); }
            const datos = await r.json().catch(() => ({}));
            if (r.status === 401) { location.href = MSG_CONFIG.acceso; throw new Error('Sesión expirada.'); }
            if (!r.ok) throw new Error(datos.error || 'No se pudo completar la solicitud.');
            return datos;
        },
        listar: () => ApiReal._('GET', '/conversaciones').then((d) => d.conversaciones),
        mensajes: (id, o = {}) => ApiReal._('GET', `/conversaciones/${id}/mensajes?` + new URLSearchParams(o)),
        enviar: (id, texto) => ApiReal._('POST', `/conversaciones/${id}/mensajes`, { texto }).then((d) => d.mensaje),
        leer: (id) => ApiReal._('POST', `/conversaciones/${id}/leer`, {}),
        archivar: (id, valor) => ApiReal._('POST', `/conversaciones/${id}/archivar`, { archivada: valor }),
        silenciar: (id, valor) => ApiReal._('POST', `/conversaciones/${id}/silenciar`, { silenciada: valor }),
        bloquear: (id, valor) => ApiReal._('POST', `/conversaciones/${id}/bloquear`, { bloqueado: valor }),
        reportar: (id, motivo, detalle) => ApiReal._('POST', `/conversaciones/${id}/reportar`, { motivo, detalle }),
        buscarUsuarios: (q) => ApiReal._('GET', '/usuarios?q=' + encodeURIComponent(q)).then((d) => d.usuarios),
        crear: (usuarioId, productoId) => ApiReal._('POST', '/conversaciones', { usuarioId, productoId }).then((d) => d.conversacion)
    };

    // Datos de ejemplo SOLO para ver el diseño. No se usan cuando demo = false.
    const Demo = (() => {
        const ahora = Date.now(), MIN = 6e4, H = 36e5, D = 864e5;
        let seq = 100;
        const f = (ms) => new Date(ahora - ms).toISOString();
        const usuarios = [
            { id: 2, nombre: 'Camila Rojas', username: 'camila.rojas', ubicacion: 'Cochabamba, Cochabamba', enLinea: true },
            { id: 3, nombre: 'Diego Mamani', username: 'dmamani', ubicacion: 'La Paz, La Paz', enLinea: false },
            { id: 4, nombre: 'Valeria Quispe', username: 'vale_q', ubicacion: 'Santa Cruz, Santa Cruz' },
            { id: 5, nombre: 'Marco Vargas', username: 'marco.v', ubicacion: 'Quillacollo, Cochabamba' },
            { id: 6, nombre: 'Lucía Flores', username: 'lucia_f', ubicacion: 'Sucre, Chuquisaca' },
            { id: 7, nombre: 'Andrés Cruz', username: 'andres.cruz', ubicacion: 'Tarija, Tarija' }
        ];
        const productos = {
            1: { id: 1, nombre: 'Laptop Lenovo ThinkPad', precio: 2500, disponible: true },
            2: { id: 2, nombre: 'Bicicleta de montaña aro 27', precio: 1800, disponible: true },
            3: { id: 3, nombre: 'Zapatillas deportivas', precio: 350, disponible: true },
            4: { id: 4, nombre: 'Juego de ollas', precio: 420, disponible: false }
        };
        const m = (propio, texto, ms, estado) => ({ id: ++seq, propio, texto, fecha: f(ms), estado: propio ? (estado || 'leido') : null });
        const convs = [
            { id: 1, usuario: usuarios[0], producto: productos[1], archivada: false, silenciada: false, bloqueado: false, noLeidos: 2,
              mensajes: [m(true, 'Hola, estoy interesado en este producto. ¿Sigue disponible?', 3 * H + 20 * MIN), m(false, 'Hola. Sí, todavía está disponible.', 3 * H), m(true, '¿Aceptas Bs 2.300?', 2 * H + 30 * MIN, 'entregado'), m(false, 'Podría hacerte un pequeño descuento si pasas a recogerla hoy.', 14 * MIN), m(false, '¿Te queda bien por la zona de Cala Cala?', 12 * MIN)] },
            { id: 2, usuario: usuarios[1], producto: productos[2], archivada: false, silenciada: false, bloqueado: false, noLeidos: 0,
              mensajes: [m(false, 'Buenas, vi tu consulta sobre la bicicleta.', D + 5 * H), m(true, '¿Realizas entregas?', D + 4 * H), m(false, 'Solo dentro de La Paz. Te puedo enviar la ubicación.', D + 3 * H), m(true, 'Perfecto, gracias. Te confirmo mañana.', D + 2 * H, 'enviado')] },
            { id: 3, usuario: usuarios[2], producto: productos[3], archivada: false, silenciada: false, bloqueado: false, noLeidos: 1,
              mensajes: [m(true, 'Hola, estoy interesado en este producto. ¿Sigue disponible?', 3 * D + 2 * H), m(false, '¿Qué talla necesitas? Tengo de la 39 a la 43.', 3 * D)] },
            { id: 4, usuario: usuarios[3], producto: null, archivada: false, silenciada: false, bloqueado: false, noLeidos: 0,
              mensajes: [m(false, 'Gracias por la atención, todo salió bien.', 9 * D), m(true, 'A ti, ¡un gusto!', 9 * D - H)] },
            { id: 5, usuario: usuarios[4], producto: productos[4], archivada: true, silenciada: false, bloqueado: false, noLeidos: 0,
              mensajes: [m(false, 'Ya vendí el juego de ollas, disculpa.', 20 * D)] }
        ];
        const resumen = (c) => {
            const u = c.mensajes[c.mensajes.length - 1];
            const { mensajes, ...r } = c;
            return { ...r, producto: c.producto && { ...c.producto }, usuario: { ...c.usuario }, ultimoMensaje: u ? { texto: u.texto, fecha: u.fecha, propio: u.propio } : null };
        };
        const buscar = (id) => convs.find((c) => c.id === id);
        return {
            async listar() { await espera(350); return convs.map(resumen); },
            async mensajes(id) { await espera(200); const c = buscar(id); return { mensajes: c.mensajes.map((x) => ({ ...x })), hayMas: false }; },
            async enviar(id, texto) {
                await espera(450);
                const c = buscar(id), x = { id: ++seq, propio: true, texto, fecha: new Date().toISOString(), estado: 'enviado' };
                c.mensajes.push(x); return { ...x };
            },
            async leer(id) { buscar(id).noLeidos = 0; },
            async archivar(id, v) { buscar(id).archivada = v; },
            async silenciar(id, v) { buscar(id).silenciada = v; },
            async bloquear(id, v) { buscar(id).bloqueado = v; },
            async reportar() { await espera(400); },
            async buscarUsuarios(q) { await espera(150); const n = norm(q); return usuarios.filter((u) => norm(u.nombre + ' ' + u.username).includes(n)); },
            async crear(usuarioId, productoId) {
                // Vendedor y producto que llegan desde Mercado (modo local): se toman de su catálogo de ejemplo (MERCADO_DEMO)
                const pm = (window.MERCADO_DEMO || []).find((x) => String(x.id) === String(productoId));
                const deMercado = Boolean(pm) && 'v' + pm.vendedorId === String(usuarioId);
                if (deMercado && !usuarios.some((u) => String(u.id) === String(usuarioId))) {
                    usuarios.push({ id: 'v' + pm.vendedorId, nombre: pm.vendedor.charAt(0).toUpperCase() + pm.vendedor.slice(1), username: pm.vendedor, ubicacion: pm.ubicacion });
                }
                if (!usuarios.some((u) => String(u.id) === String(usuarioId))) throw new Error('No encontramos al vendedor.');
                let c = convs.find((x) => String(x.usuario.id) === String(usuarioId));   // se reutiliza la conversación existente
                if (!c) { c = { id: ++seq, usuario: usuarios.find((u) => String(u.id) === String(usuarioId)), producto: null, archivada: false, silenciada: false, bloqueado: false, noLeidos: 0, mensajes: [] }; convs.push(c); }
                if (deMercado) c.producto = { id: pm.id, nombre: pm.nombre, precio: pm.precio, disponible: pm.disponible !== false, imagen: pm.imagen || undefined };
                else if (productoId && productos[productoId]) c.producto = productos[productoId];
                return resumen(c);
            }
        };
    })();
    const Datos = MSG_CONFIG.demo ? Demo : ApiReal;

    // ===== Estado =====
    let conversaciones = [];
    let activaId = null;
    let filtro = 'todas';
    let busqueda = '';
    let cargandoLista = true;
    let errorLista = false;
    let enviando = false;
    const cache = new Map();        // id -> { lista, hayMas }
    const borradores = new Map();   // id -> texto sin enviar
    const porId = (id) => conversaciones.find((c) => c.id === id);
    const fechaUlt = (c) => (c.ultimoMensaje ? new Date(c.ultimoMensaje.fecha).getTime() : 0);

    // ===== Lista de conversaciones =====
    function visibles() {
        const q = norm(busqueda);
        return conversaciones.filter((c) => {
            if (filtro === 'archivadas') { if (!c.archivada) return false; }
            else {
                if (c.archivada) return false;
                if (filtro === 'noleidas' && !c.noLeidos) return false;
            }
            // una conversación sin mensajes no aparece como chat vacío, salvo la que se está usando
            if (!c.ultimoMensaje && c.id !== activaId && !borradores.get(c.id)) return false;
            if (q) {
                const pajar = norm(c.usuario.nombre + ' ' + c.usuario.username + ' ' + (c.producto ? c.producto.nombre : '') + ' ' + (c.ultimoMensaje ? c.ultimoMensaje.texto : ''));
                if (!pajar.includes(q)) return false;
            }
            return true;
        }).sort((a, b) => fechaUlt(b) - fechaUlt(a));
    }
    const totalNoLeidos = () => conversaciones.reduce((s, c) => s + (c.archivada ? 0 : c.noLeidos || 0), 0);

    function pintarContadores() {
        const n = totalNoLeidos();
        const pill = $('totalNoLeidos');
        pill.hidden = !n;
        pill.textContent = n === 1 ? '1 sin leer' : n + ' sin leer';
        $('listaSub').textContent = n ? (n === 1 ? '1 mensaje sin leer' : n + ' mensajes sin leer') : 'Sin mensajes pendientes';
        const chip = $('chipNoLeidas');
        chip.hidden = !n; chip.textContent = n;
        document.title = (n ? '(' + n + ') ' : '') + 'Mensajes — LIBREX';
    }

    function avisoLista(icon, titulo, texto, accion) {
        const c = el('div', 'lista-aviso');
        c.append(icono(icon));
        const t = el('div'); t.append(el('strong', '', titulo), document.createTextNode(texto));
        c.append(t);
        if (accion) c.append(accion);
        return c;
    }

    function pintarLista() {
        const caja = $('listaConv');
        caja.replaceChildren();
        pintarContadores();
        if (cargandoLista) { for (let i = 0; i < 5; i++) caja.append(el('div', 'skeleton')); return; }
        if (errorLista) {
            const b = el('button', 'auth-switch-link', 'Reintentar');
            b.type = 'button'; b.addEventListener('click', cargarLista);
            caja.append(avisoLista('alerta', 'No pudimos cargar tus mensajes.', 'Inténtalo nuevamente.', b));
            return;
        }
        const items = visibles();
        if (!items.length) {
            if (busqueda) caja.append(avisoLista('buscar', 'No encontramos conversaciones', 'Prueba con otro nombre o producto.'));
            else if (filtro === 'noleidas') caja.append(avisoLista('campana', 'Todo al día', 'No tienes mensajes sin leer.'));
            else if (filtro === 'archivadas') caja.append(avisoLista('archivar', 'Sin archivadas', 'Las conversaciones que archives aparecerán aquí.'));
            else caja.append(avisoLista('chat', 'Aún no hay conversaciones', 'Escribe a un vendedor desde Mercado o inicia un nuevo mensaje.'));
            return;
        }
        items.forEach((c, i) => caja.append(fila(c, i)));
    }

    function fila(c, i) {
        const b = el('button', 'conv' + (c.id === activaId ? ' is-active' : '') + (c.noLeidos ? ' is-nuevo' : ''));
        b.type = 'button'; b.setAttribute('role', 'listitem'); b.style.setProperty('--k', Math.min(i, 10));
        if (c.id === activaId) b.setAttribute('aria-current', 'true');
        b.append(avatar(c.usuario));
        const main = el('div', 'conv-main');
        const l1 = el('div', 'conv-l1');
        l1.append(el('span', 'conv-nombre', c.usuario.nombre));
        if (c.ultimoMensaje) l1.append(el('span', 'conv-hora', etiquetaLista(new Date(c.ultimoMensaje.fecha))));
        const l2 = el('div', 'conv-l2');
        const prev = el('span', 'conv-prev');
        const borr = borradores.get(c.id);
        if (borr && c.id !== activaId) { prev.append(Object.assign(el('i'), { textContent: 'Borrador: ' }), document.createTextNode(borr)); }
        else if (c.ultimoMensaje) { if (c.ultimoMensaje.propio) prev.append(Object.assign(el('i'), { textContent: 'Tú: ' })); prev.append(document.createTextNode(c.ultimoMensaje.texto)); }
        else prev.textContent = 'Conversación nueva';
        l2.append(prev);
        if (c.noLeidos) { const nl = el('span', 'badge-nl', c.noLeidos > 99 ? '99+' : c.noLeidos); nl.setAttribute('aria-label', c.noLeidos + ' sin leer'); l2.append(nl); }
        main.append(l1, l2);
        if (c.producto) { const p = el('div', 'conv-prod'); p.append(miniatura(c.producto), el('span', '', c.producto.nombre)); main.append(p); }
        b.append(main);
        b.addEventListener('click', () => abrir(c.id));
        return b;
    }

    // ===== Panel derecho: estados vacíos =====
    function svgVacio() {
        const s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 220 170'); s.setAttribute('fill', 'none'); s.setAttribute('aria-hidden', 'true');
        s.innerHTML = `
            <defs>
                <linearGradient id="vg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0066FF"/><stop offset="1" stop-color="#00E5FF"/></linearGradient>
                <linearGradient id="vg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06122d"/><stop offset="1" stop-color="#0a2a66"/></linearGradient>
            </defs>
            <circle cx="110" cy="86" r="70" fill="rgba(0,102,255,.10)"/>
            <g class="fl-a"><path d="M40 44h86a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14H80l-22 18V102h-18a14 14 0 0 1-14-14V58a14 14 0 0 1 14-14Z" fill="url(#vg2)" stroke="url(#vg1)" stroke-width="2.4" stroke-linejoin="round"/>
                <circle cx="58" cy="73" r="4" fill="#fff"/><circle cx="83" cy="73" r="4" fill="#00E5FF"/><circle cx="108" cy="73" r="4" fill="#80F3FF"/></g>
            <g class="fl-b"><path d="M96 98h84a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14h-14v14l-20-14H96a14 14 0 0 1-14-14v-26a14 14 0 0 1 14-14Z" fill="rgba(0,102,255,.35)" stroke="#00E5FF" stroke-width="2" stroke-linejoin="round" transform="translate(-6 -8)"/>
                <path d="M100 118h62M100 132h38" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85" transform="translate(-6 -8)"/></g>
            <circle cx="186" cy="38" r="3" fill="#00E5FF"/><circle cx="30" cy="30" r="2.2" fill="#fff"/><circle cx="196" cy="96" r="2" fill="#80F3FF"/>`;
        return s;
    }
    function pintarVacio() {
        const caja = $('chatVacio');
        caja.replaceChildren();
        const w = el('div', 'vacio-caja');
        w.append(svgVacio());
        if (!conversaciones.length && !cargandoLista && !errorLista) {
            w.append(el('h3', '', 'Tu espacio de comunicación'),
                el('p', '', 'Aquí aparecerán tus conversaciones con compradores y vendedores de LIBREX.'));
            const b = el('button', 'btn-auth-submit btn-inline'); b.type = 'button'; b.append(el('span', '', 'Nuevo mensaje')); b.prepend(icono('plus'));
            b.addEventListener('click', abrirNuevo); w.append(b);
        } else {
            w.append(el('h3', '', 'Selecciona una conversación'), el('p', '', 'Elige un chat para comenzar a comunicarte.'));
        }
        caja.append(w);
    }

    // ===== Abrir conversación =====
    async function abrir(id) {
        const c = porId(id);
        if (!c) return;
        guardarBorrador();
        cerrarMenu(); cerrarInfo();
        activaId = id;
        app.dataset.vista = 'chat';
        $('chatVacio').hidden = true; $('chatActivo').hidden = false;
        $('chatError').hidden = true;
        pintarCabecera(); pintarProducto(); pintarComposer();
        pintarLista();
        const cab = cache.get(id);
        if (cab) pintarMensajes(true);
        else {
            const caja = $('chatMensajes'); caja.replaceChildren(el('div', 'skeleton'), el('div', 'skeleton'));
            try {
                const r = await Datos.mensajes(id);
                cache.set(id, { lista: r.mensajes, hayMas: r.hayMas });
            } catch (e) { if (activaId === id) mostrarError('No pudimos cargar tus mensajes. Inténtalo nuevamente.'); return; }
            if (activaId !== id) return;
            pintarMensajes(true);
        }
        if (c.noLeidos) {
            try { await Datos.leer(id); c.noLeidos = 0; pintarLista(); } catch { /* se reintentará en la siguiente actualización */ }
        }
        if (matchMedia('(hover: hover)').matches) $('composerTexto').focus({ preventScroll: true });
    }

    function pintarCabecera() {
        const c = porId(activaId);
        const a = $('chatAvatar'); a.replaceChildren(avatar(c.usuario, '2.6rem'));
        $('chatNombre').textContent = c.usuario.nombre;
        const sub = $('chatSub'); sub.replaceChildren();
        sub.append(document.createTextNode('@' + c.usuario.username));
        if (typeof c.usuario.enLinea === 'boolean') {
            sub.append(document.createTextNode(' · '));
            const s = el('span', c.usuario.enLinea ? 'en-linea' : '', c.usuario.enLinea ? 'En línea' : 'Desconectado');
            sub.append(s);
        }
    }

    function pintarProducto() {
        const c = porId(activaId), caja = $('chatProducto');
        caja.replaceChildren();
        if (!c.producto) { caja.hidden = true; return; }   // conversación general: sin tarjeta
        const p = c.producto;
        const img = el('div', 'prod-img');
        if (p.imagen) { const i = el('img'); i.src = p.imagen; i.alt = ''; img.append(i); } else img.append(icono('caja'));
        const info = el('div', 'prod-info');
        info.append(el('div', 'prod-nombre', p.nombre));
        const l = el('div', 'prod-linea');
        l.append(el('span', 'prod-precio', precio(p.precio)), el('span', 'estado-disp' + (p.disponible ? '' : ' no'), p.disponible ? 'Disponible' : 'No disponible'));
        info.append(l);
        const ver = el('a', 'auth-switch-link btn-ver', 'Ver producto'); ver.href = MSG_CONFIG.urlProducto(p.id);
        caja.append(img, info, ver);
        caja.hidden = false;
    }

    // ===== Mensajes =====
    function pintarMensajes(abajo) {
        const caja = $('chatMensajes');
        const datos = cache.get(activaId);
        const previo = caja.scrollHeight - caja.scrollTop;
        caja.replaceChildren();
        if (datos.hayMas) {
            const b = el('button', 'btn-mas', 'Cargar mensajes anteriores'); b.type = 'button';
            b.addEventListener('click', cargarAnteriores); caja.append(b);
        }
        let ultimoDia = null, ultimoRem = null;
        datos.lista.forEach((m, i) => {
            const f = new Date(m.fecha);
            if (!ultimoDia || !mismoDia(ultimoDia, f)) { caja.append(el('div', 'dia-sep', etiquetaDia(f))); ultimoRem = null; }
            ultimoDia = f;
            const sig = datos.lista[i + 1];
            const sigMismo = sig && sig.propio === m.propio && mismoDia(new Date(sig.fecha), f);
            const nodo = el('div', 'msg ' + (m.propio ? 'propio' : 'recibido') + (ultimoRem === m.propio ? ' junto' : '') + (sigMismo ? ' junto-sig' : ''));
            nodo.append(el('div', 'burbuja', m.texto));
            const meta = el('div', 'msg-meta', hora(f));
            if (m.propio && m.estado) {   // solo con confirmación del servidor
                const t = el('span', 'tick' + (m.estado === 'leido' ? ' leido' : ''), m.estado === 'enviado' ? '✓' : '✓✓');
                t.setAttribute('aria-label', m.estado === 'leido' ? 'Leído' : m.estado === 'entregado' ? 'Entregado' : 'Enviado');
                meta.append(t);
            }
            nodo.append(meta); caja.append(nodo);
            ultimoRem = m.propio;
        });
        if (abajo) caja.scrollTop = caja.scrollHeight;
        else caja.scrollTop = caja.scrollHeight - previo;
    }
    async function cargarAnteriores() {
        const d = cache.get(activaId);
        try {
            const r = await Datos.mensajes(activaId, { antes: d.lista[0].id });
            d.lista = r.mensajes.concat(d.lista); d.hayMas = r.hayMas;
            pintarMensajes(false);
        } catch (e) { aviso(e.message, 'error'); }
    }
    function mostrarError(t) { const e = $('chatError'); e.textContent = t; e.hidden = !t; }

    // ===== Caja de redacción =====
    const campo = $('composerTexto'), btnEnviar = $('btnEnviar');
    function ajustarCampo() {
        campo.style.height = 'auto';
        campo.style.height = Math.min(campo.scrollHeight, 140) + 'px';
        btnEnviar.disabled = enviando || !campo.value.trim();
    }
    function guardarBorrador() {
        if (activaId == null) return;
        const t = campo.value;
        if (t.trim()) borradores.set(activaId, t); else borradores.delete(activaId);
    }
    function pintarComposer() {
        const c = porId(activaId);
        const bloq = $('composerBloqueado');
        bloq.replaceChildren();
        if (c.bloqueado) {
            bloq.append(el('span', '', 'Bloqueaste a este usuario. No puedes enviarle mensajes.'));
            const b = el('button', 'auth-switch-link', 'Desbloquear'); b.type = 'button'; b.addEventListener('click', () => alternarBloqueo(true)); bloq.append(b);
        }
        bloq.hidden = !c.bloqueado;
        $('composerCampos').hidden = c.bloqueado;
        campo.value = borradores.get(activaId) || c.borrador || '';
        if (c.borrador) { borradores.set(activaId, c.borrador); delete c.borrador; }
        ajustarCampo();
    }
    campo.addEventListener('input', ajustarCampo);
    campo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('composer').requestSubmit(); }
    });
    $('composer').addEventListener('submit', async (e) => {
        e.preventDefault();
        const texto = campo.value.trim();
        if (!texto || enviando) return;     // evita duplicados por pulsaciones repetidas
        if (texto.length > MSG_CONFIG.maxCaracteres) { mostrarError('El mensaje es demasiado largo.'); return; }
        const id = activaId;
        enviando = true; btnEnviar.classList.add('is-sending'); ajustarCampo(); mostrarError('');
        try {
            const m = await Datos.enviar(id, texto);
            const c = porId(id), d = cache.get(id);
            d.lista.push(m);
            c.ultimoMensaje = { texto: m.texto, fecha: m.fecha, propio: true };
            borradores.delete(id);
            if (activaId === id) { campo.value = ''; pintarMensajes(true); }
            pintarLista();
        } catch (err) {
            if (activaId === id) mostrarError('No pudimos enviar tu mensaje. Inténtalo nuevamente.');   // el texto se conserva
        } finally {
            enviando = false; btnEnviar.classList.remove('is-sending'); ajustarCampo();
            if (activaId === id && matchMedia('(hover: hover)').matches) campo.focus();
        }
    });

    // ===== Menú de opciones =====
    const menu = $('menuConv'), btnMenu = $('btnMenu');
    function item(ico, texto, fn, extra) {
        const b = el('button', 'menu-item' + (extra ? ' ' + extra : ''));
        b.type = 'button'; b.setAttribute('role', 'menuitem'); b.append(icono(ico), el('span', '', texto));
        b.addEventListener('click', () => { cerrarMenu(); fn(); });
        return b;
    }
    function abrirMenu() {
        const c = porId(activaId);
        menu.replaceChildren();
        if (MSG_CONFIG.urlPerfil) menu.append(item('usuario', 'Ver perfil', () => { location.href = MSG_CONFIG.urlPerfil(c.usuario.username); }));
        if (c.producto) menu.append(item('caja', 'Ver producto relacionado', () => { location.href = MSG_CONFIG.urlProducto(c.producto.id); }));
        menu.append(item('archivar', c.archivada ? 'Desarchivar conversación' : 'Archivar conversación', () => alternarArchivo()));
        if (MSG_CONFIG.soportaSilencio) menu.append(item('campana', c.silenciada ? 'Reactivar avisos' : 'Silenciar conversación', alternarSilencio));
        menu.append(el('div', 'menu-sep'));
        menu.append(item('bandera', 'Reportar conversación', abrirReporte, 'peligro'));
        menu.append(c.bloqueado ? item('bloquear', 'Desbloquear usuario', () => alternarBloqueo(true)) : item('bloquear', 'Bloquear usuario', confirmarBloqueo, 'peligro'));
        menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true');
        const primero = menu.querySelector('button'); if (primero) primero.focus();
    }
    function cerrarMenu() { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); }
    btnMenu.addEventListener('click', (e) => { e.stopPropagation(); menu.hidden ? abrirMenu() : cerrarMenu(); });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) cerrarMenu(); });
    menu.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const b = [...menu.querySelectorAll('button')], i = b.indexOf(document.activeElement);
        b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus();
    });

    // ===== Acciones sobre la conversación =====
    async function alternarArchivo() {
        const c = porId(activaId), nuevo = !c.archivada;
        try {
            await Datos.archivar(c.id, nuevo); c.archivada = nuevo;
            aviso(nuevo ? 'Conversación archivada.' : 'Conversación recuperada.', 'ok');
            if (nuevo && filtro !== 'archivadas') cerrarChat(); else pintarLista();
            if (activaId !== null) { pintarInfo(); }
        } catch (e) { aviso(e.message, 'error'); }
    }
    async function alternarSilencio() {
        const c = porId(activaId);
        try { await Datos.silenciar(c.id, !c.silenciada); c.silenciada = !c.silenciada; aviso(c.silenciada ? 'Avisos silenciados.' : 'Avisos reactivados.', 'ok'); }
        catch (e) { aviso(e.message, 'error'); }
    }
    async function alternarBloqueo(valor) {
        const c = porId(activaId), nuevo = !c.bloqueado;
        try {
            await Datos.bloquear(c.id, nuevo); c.bloqueado = nuevo;
            aviso(nuevo ? 'Usuario bloqueado.' : 'Usuario desbloqueado.', 'ok');
            pintarComposer(); pintarInfo();
        } catch (e) { aviso(e.message, 'error'); }
    }
    function cerrarChat() {
        guardarBorrador();
        activaId = null; app.dataset.vista = 'lista';
        $('chatActivo').hidden = true; $('chatVacio').hidden = false;
        cerrarInfo(); pintarVacio(); pintarLista();
    }
    $('btnVolver').addEventListener('click', cerrarChat);

    // ===== Ventanas =====
    const raiz = $('modalRaiz');
    let retorno = null;
    function ventana(titulo, cuerpo, pie) {
        retorno = document.activeElement;
        raiz.replaceChildren();
        const m = el('div', 'modal'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', titulo);
        const h = el('div', 'modal-head'); h.append(el('h3', '', titulo));
        const x = el('button', 'icon-btn'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.append(icono('cerrar')); x.addEventListener('click', cerrarVentana);
        h.append(x);
        const cu = el('div', 'modal-cuerpo'); cu.append(...cuerpo);
        m.append(h, cu);
        if (pie) { const p = el('div', 'modal-pie'); p.append(...pie); m.append(p); }
        raiz.append(m); raiz.hidden = false;
        return m;
    }
    function cerrarVentana() { raiz.hidden = true; raiz.replaceChildren(); if (retorno && retorno.focus) retorno.focus(); }
    raiz.addEventListener('mousedown', (e) => { if (e.target === raiz) cerrarVentana(); });
    function boton(texto, cls, fn) { const b = el('button', cls, texto); b.type = 'button'; b.addEventListener('click', fn); return b; }

    // Nuevo mensaje: buscar usuario
    let temporizadorBusqueda = null;
    function abrirNuevo() {
        const lab = el('label', 'buscador field-group'); lab.append(Object.assign(el('span', 'buscador-ico field-icon-left'), {}), Object.assign(document.createElement('input'), { className: 'nexo-input', type: 'search', placeholder: 'Buscar por nombre o usuario...', autocomplete: 'off', spellcheck: false }));
        lab.firstChild.append(icono('buscar'));
        const input = lab.querySelector('input');
        const res = el('div', 'res-usuarios');
        res.append(el('p', '', 'Escribe al menos 2 letras para buscar.'));
        ventana('Nuevo mensaje', [lab, res]);
        input.focus();
        input.addEventListener('input', () => {
            clearTimeout(temporizadorBusqueda);
            const q = input.value.trim();
            if (q.length < 2) { res.replaceChildren(el('p', '', 'Escribe al menos 2 letras para buscar.')); return; }
            temporizadorBusqueda = setTimeout(async () => {
                try {
                    const us = await Datos.buscarUsuarios(q);
                    res.replaceChildren();
                    if (!us.length) { res.append(el('p', '', 'No encontramos usuarios con ese nombre.')); return; }
                    us.forEach((u) => {
                        const b = el('button', 'res-usuario'); b.type = 'button';
                        const t = el('div'); t.append(el('b', '', u.nombre), el('small', '', '@' + u.username + (u.ubicacion ? ' · ' + u.ubicacion : '')));
                        b.append(avatar({ ...u, enLinea: undefined }, '2.4rem'), t);
                        b.addEventListener('click', () => iniciarCon(u.id));
                        res.append(b);
                    });
                } catch (e) { res.replaceChildren(el('p', '', 'No pudimos buscar usuarios. Inténtalo nuevamente.')); }
            }, 250);
        });
    }
    async function iniciarCon(usuarioId, productoId, borrador) {
        try {
            const c = await Datos.crear(usuarioId, productoId);
            const existente = porId(c.id);
            if (existente) Object.assign(existente, c); else conversaciones.push(c);
            if (borrador) (porId(c.id)).borrador = borrador;
            if (!raiz.hidden) { retorno = null; cerrarVentana(); }
            abrir(c.id);
        } catch (e) { aviso(e.message || 'No pudimos iniciar la conversación.', 'error'); }
    }

    // Reportar
    function abrirReporte() {
        const c = porId(activaId);
        const grupo = el('div', 'motivos');
        MSG_CONFIG.motivosReporte.forEach((mot, i) => {
            const l = el('label', 'motivo'); const r = document.createElement('input'); r.type = 'radio'; r.name = 'motivo'; r.value = mot; if (i === 0) r.checked = true;
            l.append(r, el('span', '', mot)); grupo.append(l);
        });
        const det = document.createElement('textarea'); det.className = 'nexo-input'; det.maxLength = 500; det.placeholder = 'Detalles adicionales (opcional)';
        const err = el('p', 'campo-error');
        const enviar = boton('Enviar reporte', 'btn-auth-submit btn-inline btn-peligro', async () => {
            const mot = grupo.querySelector('input:checked');
            if (!mot) { err.textContent = 'Selecciona un motivo.'; return; }
            enviar.disabled = true;
            try { await Datos.reportar(c.id, mot.value, det.value.trim()); cerrarVentana(); aviso('Reporte enviado. Gracias por ayudarnos a cuidar LIBREX.', 'ok'); }
            catch (e) { enviar.disabled = false; err.textContent = 'No pudimos enviar el reporte. Inténtalo nuevamente.'; }
        });
        ventana('Reportar conversación', [el('p', '', 'Cuéntanos qué ocurrió con ' + c.usuario.nombre + '. Revisaremos el caso.'), grupo, det, err], [boton('Cancelar', 'auth-switch-link', cerrarVentana), enviar]);
    }
    function confirmarBloqueo() {
        const c = porId(activaId);
        ventana('Bloquear usuario', [el('p', '', c.usuario.nombre + ' ya no podrá enviarte mensajes. Podrás desbloquearlo cuando quieras. El historial se conserva.')],
            [boton('Cancelar', 'auth-switch-link', cerrarVentana), boton('Bloquear', 'btn-auth-submit btn-inline btn-peligro', () => { cerrarVentana(); alternarBloqueo(); })]);
    }

    // ===== Panel de información =====
    const panelInfo = $('panelInfo'), velo = $('infoVelo');
    function pintarInfo() {
        if (activaId == null) return;
        const c = porId(activaId), cu = $('infoCuerpo');
        cu.replaceChildren();
        const per = el('div', 'info-perfil');
        per.append(avatar(c.usuario, '4.6rem'), el('h4', '', c.usuario.nombre), el('p', '', '@' + c.usuario.username));
        if (c.usuario.ubicacion) per.append(el('p', '', c.usuario.ubicacion));
        if (MSG_CONFIG.urlPerfil) { const ver = el('a', 'info-link', 'Ver perfil'); ver.href = MSG_CONFIG.urlPerfil(c.usuario.username); per.append(ver); }
        cu.append(per);
        if (c.producto) {
            const b = el('div', 'info-bloque'); b.append(el('h5', '', 'Producto relacionado'));
            const f = el('div', 'info-fila');
            const img = el('div', 'prod-img'); if (c.producto.imagen) { const i = el('img'); i.src = c.producto.imagen; i.alt = ''; i.addEventListener('error', () => i.replaceWith(icono('caja')), { once: true }); img.append(i); } else img.append(icono('caja'));
            const t = el('div', 'prod-info'); t.append(el('div', 'prod-nombre', c.producto.nombre));
            const l = el('div', 'prod-linea'); l.append(el('span', 'prod-precio', precio(c.producto.precio)), el('span', 'estado-disp' + (c.producto.disponible ? '' : ' no'), c.producto.disponible ? 'Disponible' : 'No disponible')); t.append(l);
            f.append(img, t); b.append(f);
            const a = el('a', 'info-link', 'Ver publicación'); a.href = MSG_CONFIG.urlProducto(c.producto.id); b.append(a);
            cu.append(b);
        }
        const op = el('div', 'info-bloque'); op.append(el('h5', '', 'Opciones'));
        const mk = (ico, txt, fn, cls) => { const b = el('button', 'menu-item' + (cls ? ' ' + cls : '')); b.type = 'button'; b.append(icono(ico), el('span', '', txt)); b.addEventListener('click', fn); return b; };
        op.append(mk('archivar', c.archivada ? 'Desarchivar' : 'Archivar', alternarArchivo),
            mk('bandera', 'Reportar', abrirReporte, 'peligro'),
            c.bloqueado ? mk('bloquear', 'Desbloquear usuario', () => alternarBloqueo()) : mk('bloquear', 'Bloquear usuario', confirmarBloqueo, 'peligro'));
        cu.append(op);
    }
    function abrirInfo() { pintarInfo(); panelInfo.classList.add('is-open'); panelInfo.setAttribute('aria-hidden', 'false'); velo.hidden = false; $('btnCerrarInfo').focus(); }
    function cerrarInfo() { panelInfo.classList.remove('is-open'); panelInfo.setAttribute('aria-hidden', 'true'); velo.hidden = true; }
    $('btnInfo').addEventListener('click', abrirInfo);
    $('btnCerrarInfo').addEventListener('click', cerrarInfo);
    velo.addEventListener('click', cerrarInfo);

    // ===== Eventos generales =====
    $('btnNuevoTop').addEventListener('click', abrirNuevo);
    $('btnNuevoLista').addEventListener('click', abrirNuevo);
    $('buscarConv').addEventListener('input', (e) => { busqueda = e.target.value.trim(); pintarLista(); });
    document.querySelectorAll('.chip[data-filtro]').forEach((b) => b.addEventListener('click', () => {
        filtro = b.dataset.filtro;
        document.querySelectorAll('.chip[data-filtro]').forEach((x) => { const a = x === b; x.classList.toggle('is-active', a); x.setAttribute('aria-selected', String(a)); });
        b.parentElement.dataset.filtroActivo = String([...b.parentElement.querySelectorAll('.chip')].indexOf(b));
        pintarLista();
    }));
    addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!raiz.hidden) cerrarVentana();
        else if (!menu.hidden) { cerrarMenu(); btnMenu.focus(); }
        else if (panelInfo.classList.contains('is-open')) cerrarInfo();
    });
    addEventListener('beforeunload', guardarBorrador);

    // ===== Comportamiento compartido con auth: cortina, foco de luz, red de nodos y pausa =====
    const rz = document.documentElement;
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const foco = $('cursorSpotlight');
    const cortina = $('pageCurtain');
    const red = window.NexoRed || { puntero() {}, onda() {} };

    function irA(url, x, y) {
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', (x ?? innerWidth / 2) + 'px');
        cortina.style.setProperty('--cy', (y ?? innerHeight / 2) + 'px');
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, reducir ? 0 : 900);
    }
    addEventListener('load', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => cortina.classList.remove('is-closing')));
    });
    // pageshow: al volver con "atrás" la cortina no debe quedar cerrada
    addEventListener('pageshow', (e) => { if (e.persisted) { cortina.classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });
    // Los enlaces internos (perfil, producto, etc.) salen con la misma cortina circular
    document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href]');
        if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || a.target === '_blank' || a.hasAttribute('download')) return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
        e.preventDefault();
        const r = a.getBoundingClientRect();
        irA(a.href, r.left + r.width / 2, r.top + r.height / 2);
    });

    addEventListener('mousemove', (e) => {
        red.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px');
        foco.style.setProperty('--my', e.clientY + 'px');
        foco.classList.add('is-active');
    }, { passive: true });
    rz.addEventListener('mouseleave', () => { red.puntero(null, null); foco.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => rz.classList.toggle('is-paused', document.hidden));

    // El teclado del móvil no debe tapar la caja de redacción
    if (window.visualViewport) {
        const ajustarAlto = () => { app.style.setProperty('--alto', visualViewport.height + 'px'); if (activaId != null) $('chatMensajes').scrollTop = $('chatMensajes').scrollHeight; };
        visualViewport.addEventListener('resize', ajustarAlto); ajustarAlto();
    }

    // ===== Carga y actualización =====
    async function cargarLista() {
        cargandoLista = true; errorLista = false; pintarLista(); pintarVacio();
        try { conversaciones = await Datos.listar(); }
        catch { errorLista = true; }
        cargandoLista = false;
        pintarLista(); pintarVacio();
        const q = new URLSearchParams(location.search);
        const pedida = Number(q.get('chat'));
        if (pedida && porId(pedida)) abrir(pedida);
        // Desde Mercado: ?vendedor=ID&producto=ID&borrador=TEXTO abre (o crea) la conversación y deja el borrador listo
        const vendedor = q.get('vendedor');
        if (vendedor && !errorLista) {
            const num = (v) => (/^\d+$/.test(v || '') ? Number(v) : v || null);
            history.replaceState(null, '', location.pathname + location.hash);   // evita repetir al recargar
            const prod = num(q.get('producto'));
            const pm = MSG_CONFIG.demo && (window.MERCADO_DEMO || []).find((x) => String(x.id) === String(prod) && String(x.vendedorId) === String(vendedor));
            iniciarCon(pm ? 'v' + vendedor : num(vendedor), prod, (q.get('borrador') || '').slice(0, MSG_CONFIG.maxCaracteres));
        }
    }
    // Actualización periódica (solo con API real): nuevos mensajes, contadores y orden
    async function refrescar() {
        if (document.hidden || cargandoLista || errorLista) return;
        try {
            const nuevas = await Datos.listar();
            conversaciones = nuevas;
            if (activaId != null && porId(activaId)) {
                const d = cache.get(activaId);
                const ult = d && d.lista.length ? d.lista[d.lista.length - 1].id : null;
                const r = await Datos.mensajes(activaId, ult ? { despues: ult } : {});
                if (d && r.mensajes.length) {
                    d.lista.push(...r.mensajes); pintarMensajes(true);
                    const c = porId(activaId); if (c.noLeidos) { await Datos.leer(activaId); c.noLeidos = 0; }
                }
            }
            pintarLista();
        } catch { /* se reintenta en el siguiente ciclo */ }
    }
    if (!MSG_CONFIG.demo) setInterval(refrescar, MSG_CONFIG.sondeoMs);

    // API pública para vincular con Mercado / Mi tienda
    window.LibrexMensajes = {
        abrirConversacion: (id) => abrir(id),
        // "Contactar vendedor": reutiliza la conversación con ese vendedor y deja el mensaje sugerido listo para revisar
        contactarVendedor: (vendedorId, productoId) =>
            iniciarCon(vendedorId, productoId, 'Hola, estoy interesado en este producto. ¿Sigue disponible?')
    };

    pintarVacio();
    cargarLista();
})();

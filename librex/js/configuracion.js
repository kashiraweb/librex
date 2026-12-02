/* LIBREX — Configuración (parte visual). La conexión con el resto del proyecto está en CFG_CONFIG y en "datos". */
(function () {
    'use strict';

    const CFG_CONFIG = {
        ingreso: 'auth.html',          // pantalla de acceso (sin sesión o al cerrar sesión)
        inicio: 'inicio.html',         // botón "Volver al inicio"
        sesionKey: 'librex_sesion',    // misma clave que guarda js/auth.js
        moneda: 'Bs',
        monedaNombre: 'Boliviano',
        idiomas: [['es', 'Español']],
        editables: ['nombre', 'apellidos', 'usuario', 'correo', 'telefono'],
        soporte: { sesiones: true, dosFactores: false, correo: false, sonidos: true, silencio: true, ubicacion: false },
        urlDosFactores: '',
        geografia: {
            Bolivia: {
                'Beni': ['Trinidad', 'Riberalta', 'Guayaramerín'],
                'Chuquisaca': ['Sucre', 'Monteagudo', 'Camargo'],
                'Cochabamba': ['Cochabamba', 'Quillacollo', 'Sacaba', 'Vinto', 'Colcapirhua', 'Tiquipaya', 'Sipe Sipe', 'Punata'],
                'La Paz': ['La Paz', 'El Alto', 'Viacha', 'Achocalla', 'Copacabana'],
                'Oruro': ['Oruro', 'Caracollo', 'Challapata'],
                'Pando': ['Cobija', 'Porvenir'],
                'Potosí': ['Potosí', 'Uyuni', 'Villazón', 'Tupiza'],
                'Santa Cruz': ['Santa Cruz de la Sierra', 'Montero', 'Warnes', 'La Guardia', 'Cotoca'],
                'Tarija': ['Tarija', 'Yacuiba', 'Bermejo', 'Villamontes']
            }
        }
    };

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso
    let sesionActiva = null;
    try { sesionActiva = localStorage.getItem(CFG_CONFIG.sesionKey); } catch { }
    if (!sesionActiva) { location.replace(CFG_CONFIG.ingreso); return; }
    function cerrarSesionLocal() { try { localStorage.removeItem(CFG_CONFIG.sesionKey); } catch { } }

    const MODO_DEMO = true;
    const dia = 864e5, ahora = Date.now();
    const LLAVE_DEMO = 'librex-config-demo';
    const CLAVE_DEMO = 'LibreX2026';
    const NOTIF_INI = {
        mensajes: { on: true, canales: ['app'] }, compras: { on: true, canales: ['app'] },
        tienda: { on: true, canales: ['app'] }, comunicacion: { on: true, canales: ['app'] },
        sonidos: true, silencio: 0, silencioHasta: 0
    };
    const copiar = (o) => JSON.parse(JSON.stringify(o));
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));

    function dispositivo() {
        const u = navigator.userAgent;
        const navegador = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Navegador';
        const nombre = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Dispositivo';
        return { nombre, navegador };
    }

    const base = MODO_DEMO ? {
        usuario: { id: 1, nombre: 'Ana', apellidos: 'Rojas Quispe', usuario: 'ana.rojas', correo: 'ana.rojas@correo.com', telefono: '', foto: null, creada: ahora - 210 * dia },
        vis: { apellidos: true, correo: false, telefono: false, registro: true, tienda: true, ubicacion: 'ciudad' },
        notif: copiar(NOTIF_INI),
        gen: { idioma: 'es', pais: 'Bolivia', departamento: 'Cochabamba', ciudad: 'Cochabamba', fecha: 'larga', efectos: true },
        acc: { texto: 'normal', contraste: false, movimiento: false },
        sesiones: [
            { id: 's1', dispositivo: 'Dispositivo', navegador: 'Navegador', inicio: ahora - 3 * 36e5, ultima: ahora, actual: true },
            { id: 's2', dispositivo: 'Android', navegador: 'Chrome', inicio: ahora - 6 * dia, ultima: ahora - 2 * dia, actual: false }
        ],
        bloqueados: [{ id: 21, nombre: 'Pedro Mamani', alias: 'pedro.m', foto: null, fecha: ahora - 30 * dia }],
        integraciones: [],
        actividad: [
            { id: 2, tipo: 'perfil', d: 'Actualizaste tu información personal', f: ahora - 12 * dia, disp: 'Windows · Chrome' },
            { id: 1, tipo: 'sesion', d: 'Iniciaste sesión', f: ahora - 3 * 36e5, disp: 'Windows · Chrome' }
        ]
    } : null;

    let demo = null;
    let claveDemo = CLAVE_DEMO;
    function cargarDemo() {
        try { const g = JSON.parse(localStorage.getItem(LLAVE_DEMO)); if (g) return g; } catch { }
        return copiar(base);
    }
    function guardarDemo() { try { localStorage.setItem(LLAVE_DEMO, JSON.stringify(demo)); } catch { } }
    function registrar(tipo, d) {
        const dv = dispositivo();
        demo.actividad.unshift({ id: Date.now(), tipo, d, f: Date.now(), disp: dv.nombre + ' · ' + dv.navegador });
        demo.actividad = demo.actividad.slice(0, 50);
    }
    const TEXTO_REGISTRO = { usuario: ['perfil', 'Actualizaste tu información personal'], vis: ['privacidad', 'Cambiaste tus opciones de privacidad'], notif: ['config', 'Cambiaste tus preferencias de notificaciones'], gen: ['config', 'Cambiaste tus preferencias generales'], acc: ['config', 'Cambiaste tus opciones de accesibilidad'] };

    const datos = {
        async obtener() {
            await espera(350);
            demo = demo || cargarDemo();
            const dv = dispositivo(), s = demo.sesiones.find((x) => x.actual);
            if (s) Object.assign(s, { dispositivo: dv.nombre, navegador: dv.navegador, ultima: Date.now() });
            return copiar(demo);
        },
        async guardar(grupo, v) {
            await espera(300);
            if (grupo === 'usuario') CFG_CONFIG.editables.forEach((k) => { demo.usuario[k] = v[k]; });
            else demo[grupo] = copiar(v);
            registrar(...TEXTO_REGISTRO[grupo]); guardarDemo();
        },
        async restablecer(grupo) { await espera(250); demo[grupo] = copiar(NOTIF_INI); registrar('config', 'Restableciste tus notificaciones'); guardarDemo(); },
        async cambiarFoto(url) { await espera(400); demo.usuario.foto = url; registrar('perfil', 'Cambiaste tu fotografía de perfil'); guardarDemo(); },
        async cambiarClave(actual, nueva) {
            await espera(500);
            if (actual !== claveDemo) throw { codigo: 'clave' };
            claveDemo = nueva; registrar('clave', 'Cambiaste tu contraseña'); guardarDemo();
        },
        async cerrarSesion(id) { await espera(300); demo.sesiones = demo.sesiones.filter((s) => s.id !== id); registrar('sesiones', 'Cerraste una sesión'); guardarDemo(); },
        async cerrarOtras() { await espera(300); demo.sesiones = demo.sesiones.filter((s) => s.actual); registrar('sesiones', 'Cerraste las demás sesiones'); guardarDemo(); },
        async desbloquear(id) { await espera(250); demo.bloqueados = demo.bloqueados.filter((b) => b.id !== id); registrar('privacidad', 'Desbloqueaste a un usuario'); guardarDemo(); },
        async desconectar(id) { await espera(300); demo.integraciones = demo.integraciones.filter((i) => i.id !== id); registrar('config', 'Desconectaste una aplicación'); guardarDemo(); },
        async solicitarDatos() {
            await espera(600);
            const { usuario, vis, notif, gen, acc, actividad } = demo;
            return { nombre: 'librex-mis-datos.json', contenido: JSON.stringify({ generado: new Date().toISOString(), perfil: usuario, preferencias: { privacidad: vis, notificaciones: notif, generales: gen, accesibilidad: acc }, actividad }, null, 2) };
        },
        async desactivar(clave) { await espera(500); if (clave !== claveDemo) throw { codigo: 'clave' }; },
        async eliminar(clave) {
            await espera(600);
            if (clave !== claveDemo) throw { codigo: 'clave' };
            try { localStorage.removeItem(LLAVE_DEMO); } catch { }
            cerrarSesionLocal();
        },
        async salir() { await espera(200); cerrarSesionLocal(); }
    };

    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const txt = (v) => String(v ?? '').trim();
    const p2 = (n) => String(n).padStart(2, '0');
    function fmt(k, f) {
        const d = new Date(f);
        if (k === 'iso') return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
        if (k === 'corta') return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
        return d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    const fecha = (f) => fmt(e.datos ? e.datos.gen.fecha : 'larga', f);
    const hora = (f) => new Date(f).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const fechaHora = (f) => fecha(f) + ', ' + hora(f);

    const SECCIONES = [
        ['cuenta', 'Mi cuenta', 'usuario', 'Tu información personal, tu fotografía y tu contraseña.'],
        ['privacidad', 'Privacidad y seguridad', 'vis', 'Qué ven los demás de ti y cómo proteges tu cuenta.'],
        ['notificaciones', 'Notificaciones', 'notif', 'Elige qué avisos quieres recibir y por dónde.'],
        ['general', 'Preferencias generales', 'gen', 'Idioma, ubicación, formato de fecha y visualización.'],
        ['accesibilidad', 'Accesibilidad', 'acc', 'Adapta LIBREX a tu forma de navegar.'],
        ['aplicaciones', 'Aplicaciones y permisos', null, 'Conexiones externas y permisos que usa LIBREX.'],
        ['administracion', 'Administración de cuenta', null, 'Descarga tus datos, desactiva o elimina tu cuenta.']
    ];
    const GRUPO = Object.fromEntries(SECCIONES.map(([k, , g]) => [k, g]));
    const ICONOS = {
        cuenta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
        privacidad: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
        notificaciones: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 004 0"/>',
        general: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
        accesibilidad: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8h14M12 8v6m0 0l-3 7m3-7l3 7"/>',
        aplicaciones: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
        administracion: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 13h18"/>'
    };
    const NOTIF = [
        ['mensajes', 'Mensajes', ['Nuevos mensajes', 'Respuestas recibidas', 'Actividad de conversaciones']],
        ['compras', 'Compras', ['Confirmaciones de operaciones', 'Cambios de estado', 'Actualizaciones importantes']],
        ['tienda', 'Mi tienda', ['Consultas de compradores', 'Actividad de publicaciones', 'Cambios relevantes en las operaciones']],
        ['comunicacion', 'Comunicación', ['Anuncios oficiales', 'Novedades de LIBREX', 'Avisos importantes', 'Eventos y actividades']]
    ];
    const CANALES = [['app', 'Dentro de LIBREX'], ['navegador', 'Navegador'], ['correo', 'Correo electrónico']];
    const canalesDisp = () => CANALES.filter(([k]) => k === 'app' || (k === 'navegador' && 'Notification' in window) || (k === 'correo' && CFG_CONFIG.soporte.correo));
    const TEXTOS = [['pequeno', 'Pequeño', 13], ['normal', 'Normal', 16], ['grande', 'Grande', 20], ['muygrande', 'Muy grande', 24]];
    const FORMATOS = [['larga', 'Día, mes abreviado y año'], ['corta', 'Día/mes/año'], ['iso', 'Año-mes-día']];
    const SILENCIOS = [[0, 'No silenciar'], [1, '1 hora'], [8, '8 horas'], [24, '24 horas']];
    const TIPOS = { sesion: 'Inicio de sesión', clave: 'Cambio de contraseña', perfil: 'Actualización de perfil', privacidad: 'Cambios de privacidad', sesiones: 'Cierre de sesiones', config: 'Cambio de configuración' };
    const REGLAS = [['len', '8 caracteres como mínimo', (p) => p.length >= 8], ['may', 'Una letra mayúscula', (p) => /[A-Z]/.test(p)], ['min', 'Una letra minúscula', (p) => /[a-z]/.test(p)], ['num', 'Un número', (p) => /\d/.test(p)]];
    const PERMISO = { granted: ['Permitido', 'ok'], denied: ['Bloqueado', 'mal'], default: ['Sin decidir', 'pend'], no: ['No compatible', 'pend'] };

    const e = { datos: null, borr: null, sec: 'cuenta', cargando: true, error: false, guardando: false, falloGuardar: false, clave: { actual: '', nueva: '', conf: '' }, permNotif: 'no' };
    const sucio = (g) => !!(e.datos && e.borr && g && JSON.stringify(e.borr[g]) !== JSON.stringify(e.datos[g]));
    const hayCambios = () => SECCIONES.some(([, , g]) => sucio(g));
    const comb = (a, g) => ({ ...a, efectos: g.efectos });
    const leer = (k) => k.split('.').reduce((o, p) => o?.[p], e.borr);
    function poner(k, v) { const p = k.split('.'), u = p.pop(); p.reduce((o, x) => o[x], e.borr)[u] = v; }

    const bloque = (t, d, c, cls = '') => `<section class="cfg-bloque ${cls}"><div class="cfg-cab"><h3>${t}</h3>${d ? `<p>${d}</p>` : ''}</div>${c}</section>`;
    const dato = (a, b) => b ? `<div class="cfg-dato"><span>${a}</span><b>${esc(b)}</b></div>` : '';
    const mini = (t, p) => `<div class="cfg-vacio"><b>${t}</b><p>${p}</p></div>`;
    const vacio = (t, p, boton) => `<div class="cfg-estado-vacio"><h2>${t}</h2><p>${p}</p>${boton || ''}</div>`;
    const iniciales = (u) => esc(((u.nombre || '?')[0] + ((u.apellidos || '')[0] || '')).toUpperCase());
    const avatar = (u, cls = '') => `<div class="cfg-avatar ${cls}">${u.foto ? `<img src="${esc(u.foto)}" alt="">` : iniciales(u)}</div>`;
    const sw = (k, tit, desc, extra = '') => `<label class="cfg-fila-op"><span class="cfg-op-txt"><b>${tit}</b>${desc ? `<small>${desc}</small>` : ''}</span><span class="cfg-sw"><input type="checkbox" role="switch" data-k="${k}"${leer(k) ? ' checked' : ''}${extra}><span class="cfg-sw-pista" aria-hidden="true"></span></span></label>`;
    const sel = (k, etq, ops, extra = '') => `<label class="cfg-campo"><span>${etq}</span><select data-k="${k}"${extra}>${ops.map(([v, n]) => `<option value="${esc(v)}"${String(leer(k)) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    const inp = (k, etq, tipo, ac, ph = '') => {
        const g = k.split('.')[1], ed = CFG_CONFIG.editables.includes(g);
        return `<label class="cfg-campo"><span>${etq}</span><input type="${tipo}" data-k="${k}" value="${esc(leer(k))}" autocomplete="${ac}"${ph ? ` placeholder="${ph}"` : ''}${ed ? '' : ' readonly'}></label>`;
    };

    function cuenta() {
        const u = e.datos.usuario, c = e.clave;
        return bloque('Fotografía de perfil', 'JPG, PNG o WebP. Máximo 2 MB.',
            `<div class="cfg-foto">${avatar(u)}<div><div class="cfg-perfil-nom">${esc(u.nombre)} ${esc(u.apellidos)}</div><div class="cfg-perfil-sub">@${esc(u.usuario)} · Cuenta creada el ${fecha(u.creada)}</div>
              <div class="cfg-acc" style="margin-top:.7rem"><button type="button" class="cfg-btn cfg-prim" data-a="foto">Cambiar fotografía</button></div></div></div>`)
        + bloque('Información personal', 'Los cambios se aplican al guardar.',
            `<div class="cfg-grid">${inp('usuario.nombre', 'Nombre', 'text', 'given-name')}${inp('usuario.apellidos', 'Apellidos', 'text', 'family-name')}${inp('usuario.usuario', 'Nombre de usuario', 'text', 'username')}${inp('usuario.correo', 'Correo electrónico', 'email', 'email', 'No registrado')}${inp('usuario.telefono', 'Número de teléfono', 'tel', 'tel', 'No registrado')}</div>${dato('Fecha de creación de la cuenta', fecha(u.creada))}`)
        + bloque('Cambiar contraseña', 'Por seguridad, necesitamos tu contraseña actual.',
            `<div class="cfg-grid">
              <label class="cfg-campo"><span>Contraseña actual</span><input type="password" id="cfgClaveA" data-c="actual" value="${esc(c.actual)}" autocomplete="current-password"></label><span></span>
              <label class="cfg-campo"><span>Nueva contraseña</span><input type="password" data-c="nueva" value="${esc(c.nueva)}" autocomplete="new-password"></label>
              <label class="cfg-campo"><span>Confirmar nueva contraseña</span><input type="password" data-c="conf" value="${esc(c.conf)}" autocomplete="new-password"></label></div>
            <ul class="cfg-reglas" id="cfgReglas">${REGLAS.map(([k, t]) => `<li data-r="${k}">${t}</li>`).join('')}</ul>
            <p class="cfg-err" id="cfgClaveE" role="alert"></p>
            <div class="cfg-acc"><button type="button" class="cfg-btn cfg-prim" data-a="clave">Actualizar contraseña</button></div>`);
    }

    function privacidad() {
        const S = CFG_CONFIG.soporte, d = e.datos;
        const ses = (s) => `<li class="cfg-item"><div class="cfg-item-info"><b>${esc(s.dispositivo)} · ${esc(s.navegador)}${s.actual ? '<span class="cfg-badge">Esta sesión</span>' : ''}</b><small>Inicio: ${fechaHora(s.inicio)} · Última actividad: ${s.actual ? 'ahora' : fechaHora(s.ultima)}</small></div>${s.actual ? '' : `<button type="button" class="cfg-btn cfg-mal" data-a="cerrarSesion" data-id="${esc(s.id)}">Cerrar sesión</button>`}</li>`;
        const blo = (b) => `<li class="cfg-item"><div class="cfg-item-pers">${avatar(b, 'mini')}<div class="cfg-item-info"><b>${esc(b.nombre)}</b><small>@${esc(b.alias)}${b.fecha ? ' · Bloqueado el ' + fecha(b.fecha) : ''}</small></div></div><button type="button" class="cfg-btn" data-a="desbloquear" data-id="${b.id}">Desbloquear</button></li>`;
        const dos = S.dosFactores && CFG_CONFIG.urlDosFactores ? `<a class="cfg-btn" href="${esc(CFG_CONFIG.urlDosFactores)}">Administrar verificación en dos pasos</a>` : '';
        return bloque('Información pública', 'Controla qué datos opcionales pueden ver otros usuarios.',
            `<div class="cfg-lista-op">${sw('vis.apellidos', 'Mostrar mis apellidos', 'Si lo desactivas, solo se verá tu nombre.')}${sw('vis.correo', 'Mostrar mi correo electrónico')}${sw('vis.telefono', 'Mostrar mi número de teléfono')}${sw('vis.registro', 'Mostrar la fecha de creación de mi cuenta')}${sw('vis.tienda', 'Mostrar la información pública de mi tienda')}</div>
            ${sel('vis.ubicacion', 'Ubicación general visible', [['ciudad', 'Ciudad o municipio'], ['departamento', 'Solo departamento'], ['oculta', 'No mostrar']])}
            <p class="cfg-nota">Tu nombre de usuario y tus publicaciones activas siempre son visibles, porque son necesarios para comprar y vender.</p>`)
        + (S.sesiones ? bloque('Sesiones activas', 'Revisa dónde tienes la cuenta abierta.',
            `<ul class="cfg-items">${d.sesiones.map(ses).join('')}</ul>${d.sesiones.length > 1 ? '<div class="cfg-acc"><button type="button" class="cfg-btn cfg-mal" data-a="cerrarOtras">Cerrar las demás sesiones</button></div>' : ''}`) : '')
        + bloque('Usuarios bloqueados', 'Las personas bloqueadas no pueden escribirte en Mensajes.',
            d.bloqueados.length ? `<ul class="cfg-items">${d.bloqueados.map(blo).join('')}</ul>` : mini('No has bloqueado a nadie.', 'Cuando bloquees a un usuario, aparecerá aquí.'))
        + bloque('Protección de cuenta', '',
            `<div class="cfg-acc"><button type="button" class="cfg-btn cfg-prim" data-a="irClave">Cambiar contraseña</button>${dos}</div>
            <ul class="cfg-consejos"><li>Usa una contraseña única que no repitas en otros sitios.</li><li>Cierra sesión en los dispositivos compartidos.</li><li>Revisa tus sesiones y cierra las que no reconozcas.</li><li>Nunca compartas tu contraseña con nadie, ni siquiera por mensajes.</li></ul>`)
        + bloque('Historial de actividad', 'Los acontecimientos importantes de tu cuenta. Nunca se registran contraseñas.',
            d.actividad.length ? `<ul class="cfg-linea">${d.actividad.slice(0, 15).map((a) => `<li>${esc(TIPOS[a.tipo] || 'Actividad')}<em>${esc(a.d)}</em><small>${fechaHora(a.f)}${a.disp ? ' · ' + esc(a.disp) : ''}</small></li>`).join('')}</ul>` : mini('Todavía no hay actividades registradas.', 'Aquí aparecerán los cambios importantes de tu cuenta.'));
    }

    function notificaciones() {
        const S = CFG_CONFIG.soporte, n = e.borr.notif, hasta = e.datos.notif.silencioHasta;
        const cards = NOTIF.map(([k, nom, items]) => `<section class="cfg-bloque"><label class="cfg-fila-op"><span class="cfg-op-txt"><b>${nom}</b><small>${items.join(' · ')}</small></span><span class="cfg-sw"><input type="checkbox" role="switch" data-k="notif.${k}.on" aria-label="Avisos de ${nom}"${n[k].on ? ' checked' : ''}><span class="cfg-sw-pista" aria-hidden="true"></span></span></label>
            <div class="cfg-canales" role="group" aria-label="Canales de ${nom}">${canalesDisp().map(([c, et]) => `<label class="cfg-chip"><input type="checkbox" data-ch="${k}:${c}"${n[k].canales.includes(c) ? ' checked' : ''}${n[k].on ? '' : ' disabled'}><span>${et}</span></label>`).join('')}</div></section>`).join('');
        const extra = (S.sonidos ? sw('notif.sonidos', 'Sonidos de notificación') : '')
            + (S.silencio ? `<div>${sel('notif.silencio', 'Silenciar notificaciones', SILENCIOS)}${hasta > Date.now() ? `<p class="cfg-nota" style="margin-top:.4rem">Silenciadas hasta las ${hora(hasta)}.</p>` : ''}</div>` : '');
        return cards + bloque('Preferencias adicionales', 'Desactivar un aviso no elimina el mensaje, la compra ni el acontecimiento original.',
            `${extra ? `<div class="cfg-lista-op">${extra}</div>` : ''}<div class="cfg-acc"><button type="button" class="cfg-btn" data-a="restablecer">Restablecer valores predeterminados</button></div>`);
    }

    function general() {
        const g = e.borr.gen, geo = CFG_CONFIG.geografia[g.pais] || {}, deps = Object.keys(geo), ciudades = geo[g.departamento] || [];
        const uno = CFG_CONFIG.idiomas.length < 2;
        const ahoraF = Date.now();
        return bloque('Idioma', uno ? 'Por ahora LIBREX está disponible solo en español.' : 'Cambia el idioma de la interfaz.',
            sel('gen.idioma', 'Idioma', CFG_CONFIG.idiomas, uno ? ' disabled' : ''))
        + bloque('País y ubicación', 'Sirve para personalizar tu experiencia y facilitar la búsqueda de productos. Tu dirección privada nunca se muestra públicamente.',
            `<div class="cfg-grid">${sel('gen.pais', 'País', Object.keys(CFG_CONFIG.geografia).map((p) => [p, p]))}${sel('gen.departamento', 'Departamento', deps.map((d) => [d, d]))}${sel('gen.ciudad', 'Ciudad o municipio', ciudades.map((c) => [c, c]))}</div>`)
        + bloque('Moneda', 'Los precios se guardan siempre en bolivianos, igual que en Mercado, Favoritos, Mis compras y Mi tienda.',
            dato('Moneda principal', `${CFG_CONFIG.monedaNombre} (${CFG_CONFIG.moneda})`))
        + bloque('Formato de fecha', '', sel('gen.fecha', 'Formato', FORMATOS.map(([k, n]) => [k, `${n} — ${fmt(k, ahoraF)}`])))
        + bloque('Visualización', '',
            `<div class="cfg-lista-op">${sw('gen.efectos', 'Efectos visuales del fondo', 'Red de nodos, foco de luz y halos. Desactívalos si prefieres una pantalla más sencilla.')}</div>${dato('Tema', 'Oscuro (único tema disponible)')}`);
    }

    function accesibilidad() {
        const a = e.borr.acc;
        return bloque('Tamaño del texto', 'Se aplica a los textos de toda la interfaz.',
            `<div class="cfg-opciones" role="radiogroup" aria-label="Tamaño del texto">${TEXTOS.map(([k, nom, px]) => `<label class="cfg-opcion"><input type="radio" name="accTexto" data-k="acc.texto" value="${k}"${a.texto === k ? ' checked' : ''}><b style="font-size:${px}px">Aa</b>${nom}</label>`).join('')}</div>
            <div class="cfg-muestra">Así se verá el texto de LIBREX con este tamaño.</div>`)
        + bloque('Visualización y movimiento', '',
            `<div class="cfg-lista-op">${sw('acc.contraste', 'Contraste alto', 'Textos más claros y bordes más marcados.')}${sw('acc.movimiento', 'Reducir movimiento', 'Quita animaciones, transiciones y el fondo animado.')}</div>`)
        + bloque('Navegación con teclado', 'Todos los controles de LIBREX se pueden usar sin ratón.',
            `<ul class="cfg-consejos"><li>Tab y Shift + Tab: avanzar y retroceder entre controles.</li><li>Espacio o Enter: activar botones e interruptores.</li><li>Esc: cerrar ventanas y paneles.</li></ul>`);
    }

    function aplicaciones() {
        const d = e.datos, est = PERMISO[e.permNotif] || PERMISO.no;
        const ayuda = e.permNotif === 'granted' ? 'Para retirar este permiso, usa los ajustes del sitio en tu navegador.' : e.permNotif === 'denied' ? 'Está bloqueado en tu navegador. Actívalo desde los ajustes del sitio.' : '';
        const conexion = (i) => `<li class="cfg-item"><div class="cfg-item-info"><b>${esc(i.nombre)}<span class="cfg-badge ok">Conectada</span></b><small>${i.fecha ? 'Conectada el ' + fecha(i.fecha) + ' · ' : ''}Permisos: ${esc((i.permisos || []).join(', ') || 'ninguno')}</small></div><button type="button" class="cfg-btn cfg-mal" data-a="desconectar" data-id="${esc(i.id)}">Desconectar</button></li>`;
        return bloque('Aplicaciones conectadas', '',
            d.integraciones.length ? `<ul class="cfg-items">${d.integraciones.map(conexion).join('')}</ul>` : mini('Todavía no hay aplicaciones externas conectadas.', 'Cuando conectes un servicio, podrás administrarlo desde aquí.'))
        + bloque('Permisos', 'Estos son los permisos que LIBREX usa y para qué.',
            `<ul class="cfg-items">
              <li class="cfg-item"><div class="cfg-item-info"><b>Notificaciones del navegador<span class="cfg-badge ${est[1]}">${est[0]}</span></b><small>Para avisarte de mensajes y compras aunque no tengas LIBREX a la vista. ${ayuda}</small></div>${e.permNotif === 'default' ? '<button type="button" class="cfg-btn cfg-prim" data-a="permiso">Permitir</button>' : ''}</li>
              <li class="cfg-item"><div class="cfg-item-info"><b>Fotografías</b><small>Solo se usan cuando eliges una imagen para tu perfil o tus publicaciones. LIBREX no accede a tu galería por su cuenta.</small></div></li></ul>`);
    }

    function administracion() {
        return bloque('Descargar mis datos', 'Incluye tu perfil, preferencias, publicaciones, favoritos, historial de compras, información de tu tienda y solicitudes enviadas en Comunicación. No incluye mensajes privados de otras personas.',
            '<div class="cfg-acc"><button type="button" class="cfg-btn cfg-prim" data-a="descargar">Descargar mis datos</button></div>')
        + bloque('Desactivar cuenta', 'Es temporal: podrás solicitar tu reactivación cuando quieras.',
            '<div class="cfg-acc"><button type="button" class="cfg-btn" data-a="desactivar">Desactivar mi cuenta</button></div>')
        + bloque('Eliminar cuenta', 'Esta acción es permanente y no se puede deshacer.',
            '<div class="cfg-acc"><button type="button" class="cfg-btn cfg-mal" data-a="eliminar">Eliminar mi cuenta</button></div>', 'cfg-peligro')
        + bloque('Cerrar sesión', '', '<div class="cfg-acc"><button type="button" class="cfg-btn" data-a="salir">Cerrar sesión</button></div>');
    }

    const VISTAS = { cuenta, privacidad, notificaciones, general, accesibilidad, aplicaciones, administracion };

    function nav() {
        $('cfgNav').innerHTML = SECCIONES.map(([k, nom]) => `<button type="button" role="tab" class="cfg-nav-btn${e.sec === k ? ' is-active' : ''}" data-s="${k}" aria-selected="${e.sec === k}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k]}</svg><span>${nom}</span></button>`).join('');
    }
    function barra() {
        const g = GRUPO[e.sec];
        $('cfgBarra').hidden = !sucio(g);
        $('cfgBarraT').textContent = e.falloGuardar ? 'No se pudo guardar. Tus valores anteriores se conservan.' : 'Tienes cambios sin guardar.';
        $('cfgGuardar').disabled = e.guardando; $('cfgGuardar').textContent = e.guardando ? 'Guardando…' : e.falloGuardar ? 'Reintentar' : 'Guardar cambios';
        $('cfgNav').querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('has-cambios', sucio(GRUPO[b.dataset.s])));
    }
    function reglasClave() {
        const p = e.clave.nueva;
        document.querySelectorAll('#cfgReglas [data-r]').forEach((li) => li.classList.toggle('on', REGLAS.find((r) => r[0] === li.dataset.r)[2](p)));
    }
    function pintar() {
        const p = $('cfgPanel');
        nav();
        if (e.cargando) { p.innerHTML = '<div class="cfg-sk"></div>'.repeat(3); $('cfgBarra').hidden = true; return; }
        if (e.error) { p.innerHTML = vacio('No pudimos cargar tu configuración', 'Revisa tu conexión e inténtalo de nuevo.', '<button type="button" class="cfg-btn cfg-prim" data-a="reintentar">Volver a intentar</button>'); $('cfgBarra').hidden = true; return; }
        const s = SECCIONES.find((x) => x[0] === e.sec);
        p.innerHTML = `<div class="cfg-sec-tit"><h2>${s[1]}</h2><p>${s[3]}</p></div>` + VISTAS[e.sec]();
        if (e.sec === 'cuenta') reglasClave();
        barra();
    }
    function repintar() {
        const a = document.activeElement;
        const sel = a && a.closest('#cfgPanel') ? (a.dataset.k ? `[data-k="${a.dataset.k}"]${a.type === 'radio' ? `[value="${a.value}"]` : ''}` : a.dataset.ch ? `[data-ch="${a.dataset.ch}"]` : '') : '';
        pintar();
        const n = sel && $('cfgPanel').querySelector(sel); if (n) n.focus();
    }

    function ajustarEfectos() { if (window.LibrePrefs) LibrePrefs.aplicar(comb(e.borr.acc, e.borr.gen)); }
    function copiarBorrador() { e.borr = { usuario: copiar(e.datos.usuario), vis: copiar(e.datos.vis), notif: copiar(e.datos.notif), gen: copiar(e.datos.gen), acc: copiar(e.datos.acc) }; }
    function validar() {
        const u = e.borr.usuario, r = (k, m) => ({ k, m });
        if (txt(u.nombre).length < 2) return r('nombre', 'Escribe tu nombre.');
        if (txt(u.apellidos).length < 2) return r('apellidos', 'Escribe tus apellidos.');
        if (!/^[a-z0-9._]{3,20}$/i.test(txt(u.usuario))) return r('usuario', 'El nombre de usuario debe tener de 3 a 20 letras, números, puntos o guiones bajos.');
        if (txt(u.correo) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(txt(u.correo))) return r('correo', 'Escribe un correo válido.');
        if (txt(u.telefono) && !/^\+?[\d\s-]{7,16}$/.test(txt(u.telefono))) return r('telefono', 'Escribe un teléfono válido.');
        return null;
    }
    function preparar(g) {
        const v = copiar(e.borr[g]);
        if (g === 'usuario') CFG_CONFIG.editables.forEach((k) => { v[k] = txt(v[k]); });
        if (g === 'notif' && v.silencio !== e.datos.notif.silencio) v.silencioHasta = v.silencio ? Date.now() + v.silencio * 36e5 : 0;
        return v;
    }
    function sincronizarPrefs() { if (window.LibrePrefs) LibrePrefs.guardar(comb(e.datos.acc, e.datos.gen)); }

    async function guardar() {
        const g = GRUPO[e.sec]; if (!g || e.guardando) return;
        document.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
        if (g === 'usuario') {
            const er = validar();
            if (er) { const i = document.querySelector(`[data-k="usuario.${er.k}"]`); if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } toast(er.m); return; }
        }
        e.guardando = true; e.falloGuardar = false; barra();
        try {
            await datos.guardar(g, preparar(g));
            e.datos = await datos.obtener(); e.borr[g] = copiar(e.datos[g]);
            sincronizarPrefs(); toast('Cambios guardados');
        } catch (er) { if (!fallo(er)) e.falloGuardar = true; }
        e.guardando = false; repintar();
    }
    function descartar() {
        const g = GRUPO[e.sec]; if (!g) return;
        e.borr[g] = copiar(e.datos[g]); e.falloGuardar = false; ajustarEfectos(); repintar();
    }

    let tAviso, accion = null;
    function toast(t) { const el = $('cfgToast'); el.textContent = t; el.classList.add('is-visible'); clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove('is-visible'), 2800); }
    function modal(titulo, texto, boton, campos, fn, peligro) {
        accion = fn; $('cfgModalT').textContent = titulo; $('cfgModalP').textContent = texto; $('cfgSi').textContent = boton;
        $('cfgSi').className = 'cfg-btn ' + (peligro ? 'cfg-mal' : 'cfg-prim');
        $('cfgModalC').innerHTML = campos.map((c) => `<label class="cfg-campo"><span>${c.etq}</span><input name="${c.id}" type="${c.tipo}" autocomplete="${c.ac || 'off'}"${c.ph ? ` placeholder="${c.ph}"` : ''}></label>`).join('');
        $('cfgModalE').textContent = ''; $('cfgModal').hidden = false;
        (campos.length ? $('cfgModalC').querySelector('input') : $('cfgNo')).focus();
    }
    const cerrarModal = () => { $('cfgModal').hidden = true; accion = null; };
    function mensajeError(er) {
        if (er && er.codigo === 'clave') return 'La contraseña no es correcta.';
        if (er && er.codigo === 'texto') return 'Escribe exactamente ELIMINAR para confirmar.';
        return 'No se pudo completar la acción. Inténtalo de nuevo.';
    }
    function fallo(er) {
        if (!er || er.codigo !== 401) return false;
        modal('Tu sesión caducó', 'Por seguridad, vuelve a iniciar sesión para continuar. Los cambios sin guardar no se aplicaron.', 'Iniciar sesión', [], async () => irA(CFG_CONFIG.ingreso, $('cfgSi')));
        return true;
    }
    async function ejecutar() {
        if (!accion) return;
        const campos = [...$('cfgModalC').querySelectorAll('input')], v = {};
        const falta = campos.find((i) => !i.value.trim());
        if (falta) { $('cfgModalE').textContent = 'Completa todos los campos.'; falta.focus(); return; }
        campos.forEach((i) => { v[i.name] = i.value; });
        $('cfgSi').disabled = true;
        const fn = accion;
        try { await fn(v); if (accion === fn) cerrarModal(); }
        catch (er) { if (fallo(er)) { $('cfgSi').disabled = false; return; } $('cfgModalE').textContent = mensajeError(er); }
        $('cfgSi').disabled = false;
    }
    function irA(url, el) {
        const r = el.getBoundingClientRect(), c = $('pageCurtain');
        document.body.classList.add('is-leaving'); c.style.setProperty('--cx', r.left + r.width / 2 + 'px'); c.style.setProperty('--cy', r.top + r.height / 2 + 'px'); c.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
    async function recargar() { e.datos = await datos.obtener(); }
    async function cargar() {
        e.cargando = true; e.error = false; pintar();
        try {
            e.datos = await datos.obtener(); copiarBorrador();
            e.permNotif = 'Notification' in window ? Notification.permission : 'no';
            sincronizarPrefs();
        } catch { e.error = true; }
        e.cargando = false; pintar();
    }
    async function accionar(fn, ok, falla) {
        try { await fn(); if (ok) toast(ok); await recargar(); repintar(); }
        catch (er) { if (!fallo(er)) toast(falla || 'No se pudo completar la acción. Inténtalo de nuevo.'); }
    }

    function reducir(img) {
        const t = 256, c = document.createElement('canvas'), lado = Math.min(img.width, img.height);
        c.width = c.height = t;
        c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, t, t);
        return c.toDataURL('image/jpeg', 0.85);
    }
    function leerImagen(f) {
        return new Promise((ok, mal) => {
            const r = new FileReader();
            r.onerror = () => mal({ codigo: 'imagen' });
            r.onload = () => { const i = new Image(); i.onload = () => (i.width >= 64 && i.height >= 64 ? ok(reducir(i)) : mal({ codigo: 'imagen' })); i.onerror = () => mal({ codigo: 'imagen' }); i.src = r.result; };
            r.readAsDataURL(f);
        });
    }
    async function subirFoto(ev) {
        const f = ev.target.files[0]; ev.target.value = '';
        if (!f) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { toast('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
        if (f.size > 2 * 1024 * 1024) { toast('La imagen supera los 2 MB.'); return; }
        try {
            const url = await leerImagen(f);
            await datos.cambiarFoto(url); await recargar(); e.borr.usuario.foto = e.datos.usuario.foto; repintar(); toast('Fotografía actualizada');
        } catch (er) { if (er && er.codigo === 'imagen') toast('El archivo no es una imagen válida.'); else if (!fallo(er)) toast('No se pudo actualizar la fotografía.'); }
    }

    async function cambiarClave(btn) {
        const c = e.clave, err = $('cfgClaveE'); err.textContent = '';
        if (!c.actual) { err.textContent = 'Escribe tu contraseña actual.'; $('cfgClaveA').focus(); return; }
        if (!REGLAS.every((r) => r[2](c.nueva))) { err.textContent = 'La nueva contraseña no cumple los requisitos.'; return; }
        if (c.nueva === c.actual) { err.textContent = 'La nueva contraseña debe ser distinta de la actual.'; return; }
        if (c.nueva !== c.conf) { err.textContent = 'Las contraseñas nuevas no coinciden.'; return; }
        btn.disabled = true;
        try {
            await datos.cambiarClave(c.actual, c.nueva);
            e.clave = { actual: '', nueva: '', conf: '' }; await recargar(); toast('Contraseña actualizada'); repintar();
        } catch (er) {
            if (!fallo(er)) err.textContent = er && er.codigo === 'clave' ? 'La contraseña actual no es correcta.' : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.';
            btn.disabled = false;
        }
    }
    async function descargar(btn) {
        btn.disabled = true;
        try {
            const r = await datos.solicitarDatos(), url = URL.createObjectURL(new Blob([r.contenido], { type: 'application/json' })), a = document.createElement('a');
            a.href = url; a.download = r.nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast('Descarga lista');
        } catch (er) { if (!fallo(er)) toast('No se pudo generar tu archivo. Inténtalo de nuevo.'); }
        btn.disabled = false;
    }
    async function pedirPermiso() {
        if (!('Notification' in window)) return;
        e.permNotif = await Notification.requestPermission(); repintar();
        toast(e.permNotif === 'granted' ? 'Notificaciones permitidas' : 'El navegador no permitió las notificaciones');
    }
    const CAMPO_CLAVE = { id: 'clave', tipo: 'password', etq: 'Tu contraseña', ac: 'current-password' };

    function manejar(ev) {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, id = b.dataset.id;
        if (a === 'guardar') guardar();
        else if (a === 'descartar') descartar();
        else if (a === 'reintentar') cargar();
        else if (a === 'foto') $('cfgArchivo').click();
        else if (a === 'clave') cambiarClave(b);
        else if (a === 'irClave') { e.sec = 'cuenta'; pintar(); $('cfgClaveA').scrollIntoView({ block: 'center' }); $('cfgClaveA').focus(); }
        else if (a === 'cerrarSesion') modal('¿Cerrar esta sesión?', 'El dispositivo tendrá que iniciar sesión de nuevo.', 'Cerrar sesión', [], () => accionar(() => datos.cerrarSesion(id), 'Sesión cerrada'), true);
        else if (a === 'cerrarOtras') modal('¿Cerrar las demás sesiones?', 'Se cerrará la sesión en todos los demás dispositivos. Esta sesión seguirá abierta.', 'Cerrar sesiones', [], () => accionar(() => datos.cerrarOtras(), 'Sesiones cerradas'), true);
        else if (a === 'desbloquear') accionar(() => datos.desbloquear(Number(id)), 'Usuario desbloqueado');
        else if (a === 'desconectar') modal('¿Desconectar esta aplicación?', 'Perderá el acceso que tenía a tu cuenta.', 'Desconectar', [], () => accionar(() => datos.desconectar(id), 'Aplicación desconectada'), true);
        else if (a === 'permiso') pedirPermiso();
        else if (a === 'restablecer') modal('¿Restablecer notificaciones?', 'Tus preferencias de notificaciones volverán a los valores predeterminados. No se elimina ningún mensaje ni compra.', 'Restablecer', [], async () => { await datos.restablecer('notif'); await recargar(); e.borr.notif = copiar(e.datos.notif); toast('Preferencias restablecidas'); repintar(); });
        else if (a === 'descargar') descargar(b);
        else if (a === 'desactivar') modal('¿Desactivar tu cuenta?', 'Tu cuenta dejará de estar disponible según las reglas de LIBREX. Podrás solicitar su reactivación y tus registros históricos se conservarán según las políticas de LIBREX.', 'Desactivar cuenta', [CAMPO_CLAVE],
            async (v) => { await datos.desactivar(v.clave); toast('Cuenta desactivada'); await datos.salir(); setTimeout(() => irA(CFG_CONFIG.ingreso, b), 900); }, true);
        else if (a === 'eliminar') modal('¿Eliminar tu cuenta para siempre?', 'Se eliminarán tus datos personales y tus publicaciones. No se eliminan las operaciones comerciales de otros usuarios ni los registros que LIBREX debe conservar. No podrás recuperarla.', 'Eliminar para siempre',
            [CAMPO_CLAVE, { id: 'conf', tipo: 'text', etq: 'Escribe ELIMINAR para confirmar', ph: 'ELIMINAR' }],
            async (v) => { if (v.conf.trim() !== 'ELIMINAR') throw { codigo: 'texto' }; await datos.eliminar(v.clave); toast('Cuenta eliminada'); setTimeout(() => irA(CFG_CONFIG.ingreso, b), 900); }, true);
        else if (a === 'salir') accionar(async () => { await datos.salir(); irA(CFG_CONFIG.ingreso, b); });
    }

    function cambio(ev) {
        const t = ev.target;
        if (t.dataset.ch) {
            const [k, c] = t.dataset.ch.split(':'), n = e.borr.notif[k];
            const aplicar = () => { const s = new Set(n.canales); t.checked ? s.add(c) : s.delete(c); n.canales = CANALES.map((x) => x[0]).filter((x) => s.has(x)); repintar(); };
            if (c === 'navegador' && t.checked && 'Notification' in window && Notification.permission !== 'granted') {
                Notification.requestPermission().then((r) => { e.permNotif = r; if (r === 'granted') aplicar(); else { t.checked = false; toast('El navegador no permitió las notificaciones.'); } });
            } else aplicar();
            return;
        }
        if (!t.dataset.k || !t.matches('input[type="checkbox"], input[type="radio"], select')) return;
        const k = t.dataset.k, v = t.type === 'checkbox' ? t.checked : t.value;
        poner(k, k === 'notif.silencio' ? Number(v) : v);
        if (k === 'gen.pais') { const d = Object.keys(CFG_CONFIG.geografia[v] || {})[0] || ''; poner('gen.departamento', d); poner('gen.ciudad', (CFG_CONFIG.geografia[v][d] || [])[0] || ''); }
        if (k === 'gen.departamento') poner('gen.ciudad', (CFG_CONFIG.geografia[e.borr.gen.pais][v] || [])[0] || '');
        if (k.startsWith('acc.') || k === 'gen.efectos') ajustarEfectos();
        e.falloGuardar = false; repintar();
    }
    function escribir(ev) {
        const t = ev.target;
        if (t.dataset.c) { e.clave[t.dataset.c] = t.value; if (t.dataset.c === 'nueva') reglasClave(); return; }
        if (t.dataset.k && t.matches('input:not([type="checkbox"]):not([type="radio"])')) { poner(t.dataset.k, t.value); t.removeAttribute('aria-invalid'); e.falloGuardar = false; barra(); }
    }

    function ir(sec) {
        if (!VISTAS[sec]) return;
        e.sec = sec; history.replaceState(null, '', '#' + sec); pintar(); $('cfgApp').scrollTo({ top: 0 });
    }
    $('cfgPanel').addEventListener('click', manejar);
    $('cfgBarra').addEventListener('click', manejar);
    $('cfgPanel').addEventListener('change', cambio);
    $('cfgPanel').addEventListener('input', escribir);
    $('cfgNav').addEventListener('click', (ev) => { const b = ev.target.closest('[data-s]'); if (b) ir(b.dataset.s); });
    $('cfgVolver').addEventListener('click', (ev) => irA(CFG_CONFIG.inicio, ev.currentTarget));
    $('cfgArchivo').addEventListener('change', subirFoto);
    $('cfgNo').addEventListener('click', cerrarModal); $('cfgSi').addEventListener('click', ejecutar);
    $('cfgModal').addEventListener('click', (ev) => { if (ev.target === $('cfgModal')) cerrarModal(); });
    $('cfgModalC').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ejecutar(); });
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('cfgModal').hidden) cerrarModal(); });
    addEventListener('hashchange', () => { const s = location.hash.slice(1); if (VISTAS[s] && s !== e.sec) ir(s); });
    addEventListener('beforeunload', (ev) => { if (hayCambios()) { ev.preventDefault(); ev.returnValue = ''; } });

    const spot = $('cursorSpotlight');
    addEventListener('mousemove', (ev) => { NexoRed.puntero(ev.clientX, ev.clientY); spot.style.setProperty('--mx', ev.clientX + 'px'); spot.style.setProperty('--my', ev.clientY + 'px'); spot.classList.add('is-active'); }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); spot.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));
    addEventListener('pageshow', (ev) => { if (ev.persisted) { $('pageCurtain').classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });

    if (VISTAS[location.hash.slice(1)]) e.sec = location.hash.slice(1);
    cargar();
})();

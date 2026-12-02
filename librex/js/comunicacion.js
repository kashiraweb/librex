/* LIBREX — Comunicación: interfaz independiente (solo front-end). Todo en memoria; sin servidor ni WhatsApp real. */
(function () {
    'use strict';
    // ===== CONFIGURACIÓN (aquí se vinculará el servidor más adelante) =====
    const CFG = { usuario: { id: 'u1', alias: 'Tú' }, maxImg: 2 * 1024 * 1024, tiposImg: ['image/jpeg', 'image/png', 'image/webp'],
                  inicio: 'inicio.html',           // botón "Volver al inicio"
                  acceso: 'auth.html',             // sin sesión vuelve al acceso
                  sesionKey: 'librex_sesion' };    // misma clave que guarda js/auth.js

    // Página protegida (todo local, sin servidor): sin sesión vuelve al acceso; el nombre de usuario firma los comentarios
    let sesion = null;
    try { sesion = localStorage.getItem(CFG.sesionKey); } catch { /* sin almacenamiento */ }
    if (!sesion) { location.replace(CFG.acceso); return; }
    CFG.usuario.alias = sesion;
    const dia = 864e5, hace = (d) => Date.now() - d * dia;
    const CATS = ['Anuncios importantes', 'Actualizaciones', 'Mejoras de LIBREX', 'Mantenimiento', 'Información general', 'Campañas y actividades'];
    const IMP = { alta: 3, media: 2, baja: 1 };

    // ===== Datos de DEMOSTRACIÓN (sin reacciones ni votos ficticios) =====
    const D = {
        avisos: [
            { id: 1, t: 'Bienvenida a la comunidad LIBREX', b: 'Contenido de demostración: aquí la administración publicará sus comunicados oficiales.', cat: CATS[4], imp: 'media', f: hace(2), autor: 'Administración LIBREX', fx: true, com: true, likes: new Set(), coms: [], est: 'publicado' },
            { id: 2, t: 'Mantenimiento programado', b: 'Contenido de demostración: ejemplo de aviso de mantenimiento con comentarios desactivados.', cat: CATS[3], imp: 'alta', f: hace(5), autor: 'Administración LIBREX', fx: false, com: false, likes: new Set(), coms: [], est: 'publicado' },
            { id: 3, t: 'Campaña de vecinos emprendedores', b: 'Contenido de demostración: ejemplo de campaña o actividad de la comunidad.', cat: CATS[5], imp: 'baja', f: hace(12), autor: 'Administración LIBREX', fx: false, com: true, likes: new Set(), coms: [], est: 'publicado' }
        ],
        novedades: [
            { id: 1, t: 'Nueva sección Comunicación', b: 'Contenido de demostración: ejemplo de novedad publicada por la administración.', cat: 'Nuevas funcionalidades', f: hace(1), est: 'nueva' },
            { id: 2, t: 'Mejoras de seguridad', b: 'Contenido de demostración: ejemplo de actualización de seguridad.', cat: 'Actualizaciones de seguridad', f: hace(20), est: 'publicada' }
        ],
        votos: [
            { id: 1, q: '¿Qué funcionalidad te gustaría que incorporemos próximamente a LIBREX?', tipo: 'publica', ini: hace(3), fin: Date.now() + 10 * dia,
              ops: [{ t: 'Sistema de valoraciones para vendedores', v: new Set() }, { t: 'Mejoras en los filtros de búsqueda', v: new Set() }, { t: 'Nuevas categorías de productos', v: new Set() }, { t: 'Herramientas para administrar publicaciones', v: new Set() }] },
            { id: 2, q: '¿Prefieres el modo oscuro por defecto?', tipo: 'reservada', ini: hace(4), fin: Date.now() + 5 * dia, ops: [{ t: 'Sí', v: new Set() }, { t: 'No', v: new Set() }] },
            { id: 3, q: 'Consulta rápida: ¿te resulta útil guardar avisos?', tipo: 'rapida', ini: hace(30), fin: hace(2), ops: [{ t: 'Sí', v: new Set() }, { t: 'No', v: new Set() }] }
        ],
        sol: [], guardados: new Set(), leidas: new Set()
    };
    const TIPO_V = { publica: 'Votación pública', reservada: 'Votación reservada', rapida: 'Consulta rápida' };
    const ESTADOS = ['Recibida', 'En revisión', 'En proceso', 'Respondida', 'Resuelta', 'Rechazada'];
    const U = CFG.usuario.id;
    const ui = { tab: 'avisos', cat: '', orden: 'recientes', ordV: 'recientes', abiertos: new Set(), hq: '', ht: '', hd: '' };
    let admin = false, nSol = 0, enviando = false, respId = null;

    const $ = (s) => document.querySelector(s);
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (t) => new Date(t).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
    const fmtH = (t) => new Date(t).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    let tt; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3200); }
    const vacio = (m) => `<div class="empty">${m}</div>`;

    // ===== Popularidad: reacciones + comentarios + importancia, con caída por antigüedad =====
    function puntaje(a) { const edad = (Date.now() - a.f) / dia; return (a.likes.size + a.coms.length * 2 + IMP[a.imp] * 3) / Math.pow(1 + edad / 7, 1.5); }
    const ORD = {
        recientes: (a, b) => b.f - a.f,
        populares: (a, b) => puntaje(b) - puntaje(a),
        reaccionados: (a, b) => b.likes.size - a.likes.size,
        comentados: (a, b) => b.coms.length - a.coms.length,
        destacados: (a, b) => b.f - a.f
    };

    // ===== Vistas =====
    const TABS = [['avisos', 'Avisos y anuncios'], ['novedades', 'Novedades'], ['votaciones', 'Votaciones'], ['sugerencias', 'Sugerencias y quejas'], ['historial', 'Historial']];
    function pintarTabs() {
        const nuevas = D.novedades.some((n) => n.est === 'nueva' && !D.leidas.has(n.id));
        $('#tabs').innerHTML = TABS.map(([k, n]) => `<button class="tab ${ui.tab === k ? 'on' : ''}" role="tab" aria-selected="${ui.tab === k}" data-tab="${k}">${n}${k === 'novedades' && nuevas ? '<i title="Contenido nuevo"></i>' : ''}</button>`).join('');
    }
    function vAvisos() {
        let l = D.avisos.filter((a) => a.est === 'publicado' && (!ui.cat || a.cat === ui.cat)).sort(ORD[ui.orden]);
        l = [...l.filter((a) => a.fx), ...l.filter((a) => !a.fx)];          // destacados siempre primero
        const bar = `<div class="bar"><select data-f="cat" aria-label="Categoría"><option value="">Todas las categorías</option>${CATS.map((c) => `<option ${ui.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
            <select data-f="orden" aria-label="Ordenar">${[['recientes', 'Más recientes'], ['populares', 'Más populares'], ['reaccionados', 'Más reaccionados'], ['comentados', 'Más comentados'], ['destacados', 'Destacados por administración']].map(([k, n]) => `<option value="${k}" ${ui.orden === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
        return bar + (l.length ? l.map(cardAviso).join('') : vacio('Todavía no hay comunicados publicados.'));
    }
    function cardAviso(a) {
        const me = a.likes.has(U);
        const com = ui.abiertos.has(a.id) ? `<div class="cm">${a.com ? '' : '<p>La administración desactivó los comentarios en este aviso.</p>'}
            ${a.coms.map((c) => `<div class="c"><b>${esc(c.alias)}</b> <small>${fmtH(c.f)}</small><br>${esc(c.txt)}<div class="a">${c.uid === U || admin ? `<button data-act="delcom" data-id="${a.id}" data-c="${c.id}">Eliminar</button>` : ''}${c.uid !== U ? `<button data-act="repcom" data-id="${a.id}" data-c="${c.id}">Reportar</button>` : ''}</div></div>`).join('') || (a.com ? '<p>Aún no hay comentarios.</p>' : '')}
            ${a.com ? `<div class="cf"><input maxlength="300" placeholder="Escribe un comentario…" data-ci="${a.id}"><button class="b sm" data-act="addcom" data-id="${a.id}">Comentar</button></div>` : ''}</div>` : '';
        return `<article class="card ${a.fx ? 'fx' : ''}" id="aviso-${a.id}"><div class="meta">${a.fx ? '<span class="chip">★ Destacado</span>' : ''}<span class="chip">${esc(a.cat)}</span><span class="chip imp-${a.imp}">Importancia ${a.imp}</span><span>${fmt(a.f)} · ${esc(a.autor)}</span></div>
            <h3>${esc(a.t)}</h3><p>${esc(a.b)}</p>
            <div class="acts"><button class="b sm ${me ? 'on' : ''}" data-act="like" data-id="${a.id}" aria-pressed="${me}">${me ? '♥' : '♡'} ${a.likes.size}</button>
            <button class="b sm ghost" data-act="coms" data-id="${a.id}">💬 ${a.coms.length}</button>
            <button class="b sm ghost" data-act="share" data-id="${a.id}">Compartir</button>
            <button class="b sm ${D.guardados.has(a.id) ? 'on' : 'ghost'}" data-act="save" data-id="${a.id}">${D.guardados.has(a.id) ? 'Guardado' : 'Guardar'}</button>
            ${admin ? `<button class="b sm ghost" data-act="fx" data-id="${a.id}">${a.fx ? 'Quitar destacado' : 'Destacar'}</button><button class="b sm ghost" data-act="tcom" data-id="${a.id}">${a.com ? 'Desactivar' : 'Activar'} comentarios</button>` : ''}</div>${com}</article>`;
    }
    function vNovedades() {
        const l = D.novedades.filter((n) => n.est !== 'archivada').sort((a, b) => b.f - a.f);
        return l.length ? l.map((n) => { const nueva = n.est === 'nueva' && !D.leidas.has(n.id);
            return `<article class="card"><div class="meta">${nueva ? '<span class="chip st-publicada">Nueva</span>' : ''}<span class="chip">${esc(n.cat)}</span><span>${fmt(n.f)}</span></div><h3>${esc(n.t)}</h3><p>${esc(n.b)}</p>${nueva ? `<div class="acts"><button class="b sm" data-act="leer" data-id="${n.id}">Marcar como leída</button></div>` : ''}</article>`; }).join('') : vacio('No existen novedades recientes.');
    }
    const total = (v) => v.ops.reduce((s, o) => s + o.v.size, 0);
    function vVotaciones() {
        const ahora = Date.now();
        const l = [...D.votos].sort(ui.ordV === 'votadas' ? (a, b) => Math.max(...b.ops.map((o) => o.v.size)) - Math.max(...a.ops.map((o) => o.v.size)) : ui.ordV === 'part' ? (a, b) => total(b) - total(a) : (a, b) => b.ini - a.ini);
        const bar = `<div class="bar"><select data-f="ordV" aria-label="Ordenar votaciones">${[['recientes', 'Más recientes'], ['votadas', 'Propuestas más votadas'], ['part', 'Mayor participación']].map(([k, n]) => `<option value="${k}" ${ui.ordV === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
        const abiertas = D.votos.some((v) => v.fin > ahora);
        return bar + (abiertas ? '' : vacio('Actualmente no hay consultas abiertas.')) + l.map((v) => {
            const fin = v.fin <= ahora, voto = v.ops.findIndex((o) => o.v.has(U)), n = total(v);
            const ver = fin || (v.tipo !== 'reservada' && voto >= 0);
            const cuerpo = voto < 0 && !fin ? `<form data-vf="${v.id}">${v.ops.map((o, i) => `<label class="opt"><input type="radio" name="o${v.id}" value="${i}">${esc(o.t)}</label>`).join('')}<div class="acts"><button class="b sm p">Registrar voto</button></div></form>`
                : ver ? v.ops.map((o, i) => `<div class="res ${i === voto ? 'mine' : ''}"><span>${esc(o.t)}</span> — ${o.v.size} (${n ? Math.round(o.v.size / n * 100) : 0}%)<div><i style="width:${n ? o.v.size / n * 100 : 0}%"></i></div></div>`).join('')
                : '<p>Voto registrado. Los resultados se mostrarán cuando finalice la votación.</p>';
            return `<article class="card"><div class="meta"><span class="chip">${TIPO_V[v.tipo]}</span><span class="chip ${fin ? '' : 'st-publicada'}">${fin ? 'Finalizada' : 'Abierta'}</span><span>${fmt(v.ini)} → ${fmt(v.fin)}</span><span>${n} participante${n === 1 ? '' : 's'}</span></div><h3>${esc(v.q)}</h3>${cuerpo}</article>`;
        }).join('');
    }
    function vSug() {
        const l = D.sol.filter((s) => s.uid === U).sort((a, b) => b.f - a.f);
        return `<div class="bar"><p class="sp">Tus comunicaciones son privadas: solo tú y la administración pueden verlas.</p><button class="b p" data-act="nueva">Enviar sugerencia o queja</button></div>` +
            (l.length ? l.map((s) => `<article class="card"><div class="meta"><span class="chip">${s.id}</span><span class="chip st-${s.est.toLowerCase().replace(' ', '')}">${s.est}</span><span class="chip">${esc(s.tipo)}</span><span>Enviada ${fmtH(s.f)} · Actualizada ${fmtH(s.act)}</span></div><h3>${esc(s.asunto)}</h3><p>${esc(s.desc)}</p>
                <p style="margin-top:8px;font-size:.8rem">Notificación externa (WhatsApp): <b>pendiente</b> — requiere el servidor; aún no se ha enviado nada.</p>
                ${s.resp ? `<div class="cm"><b>Respuesta de administración</b><p>${esc(s.resp)}</p></div>` : ''}
                ${admin ? `<div class="acts"><select data-est="${s.id}" style="width:auto">${ESTADOS.map((e) => `<option ${e === s.est ? 'selected' : ''}>${e}</option>`).join('')}</select><button class="b sm" data-act="resp" data-id="${s.id}">Responder</button></div>` : ''}</article>`).join('') : vacio('Todavía no has enviado sugerencias o quejas.'));
    }
    function vHist() {
        const it = [];
        D.avisos.forEach((a) => { if (a.est === 'publicado') it.push({ k: 'Aviso', t: a.t, f: a.f }); if (D.guardados.has(a.id)) it.push({ k: 'Guardado', t: a.t, f: a.f }); });
        D.novedades.forEach((n) => { if (D.leidas.has(n.id)) it.push({ k: 'Novedad', t: n.t, f: n.f }); });
        D.votos.forEach((v) => { if (v.ops.some((o) => o.v.has(U))) it.push({ k: 'Votación', t: v.q, f: v.ini }); });
        D.sol.filter((s) => s.uid === U).forEach((s) => { it.push({ k: s.tipo === 'Queja' ? 'Queja' : 'Sugerencia', t: s.asunto, f: s.f }); if (s.resp) it.push({ k: 'Respuesta', t: 'Respuesta a: ' + s.asunto, f: s.act }); });
        const q = ui.hq.toLowerCase(), d = ui.hd ? new Date(ui.hd).getTime() : 0;
        const l = it.filter((x) => (!ui.ht || x.k === ui.ht) && (!q || x.t.toLowerCase().includes(q)) && x.f >= d).sort((a, b) => b.f - a.f);
        return `<div class="bar"><input type="search" placeholder="Buscar por título o asunto…" value="${esc(ui.hq)}" data-h="hq"><select data-h="ht"><option value="">Todos los tipos</option>${['Aviso', 'Guardado', 'Novedad', 'Votación', 'Sugerencia', 'Queja', 'Respuesta'].map((k) => `<option ${ui.ht === k ? 'selected' : ''}>${k}</option>`).join('')}</select><input type="date" value="${ui.hd}" data-h="hd" aria-label="Desde"></div>` +
            (l.length ? l.map((x) => `<div class="tl"><time>${fmt(x.f)}</time><span><span class="chip">${x.k}</span> ${esc(x.t)}</span></div>`).join('') : vacio('No hay actividad que coincida.'));
    }
    const VISTAS = { avisos: vAvisos, novedades: vNovedades, votaciones: vVotaciones, sugerencias: vSug, historial: vHist };
    function render(foco) { pintarTabs(); $('#vista').innerHTML = VISTAS[ui.tab](); if (foco) { const e = $(foco); if (e) { e.focus(); const n = e.value.length; e.setSelectionRange && e.type === 'search' && e.setSelectionRange(n, n); } } }

    // ===== Eventos =====
    const aviso = (id) => D.avisos.find((a) => a.id === +id);
    document.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-tab]'); if (tab) { ui.tab = tab.dataset.tab; render(); return; }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = aviso(b.dataset.id), act = b.dataset.act;
        if (act === 'like') { a.likes.has(U) ? a.likes.delete(U) : a.likes.add(U); }
        else if (act === 'coms') { ui.abiertos.has(a.id) ? ui.abiertos.delete(a.id) : ui.abiertos.add(a.id); }
        else if (act === 'save') { D.guardados.has(a.id) ? D.guardados.delete(a.id) : D.guardados.add(a.id); toast(D.guardados.has(a.id) ? 'Aviso guardado. Lo verás en tu historial.' : 'Aviso retirado de guardados.'); }
        else if (act === 'share') { const url = location.href.split('#')[0] + '#aviso-' + a.id; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Enlace copiado.'), () => toast('No se pudo copiar. Enlace: ' + url)); return; }
        else if (act === 'fx' && admin) a.fx = !a.fx;
        else if (act === 'tcom' && admin) a.com = !a.com;
        else if (act === 'addcom') { const i = document.querySelector(`[data-ci="${a.id}"]`), t = i.value.trim(); if (!a.com) return; if (!t) { toast('Escribe un comentario.'); return; } a.coms.push({ id: Date.now(), uid: U, alias: CFG.usuario.alias, txt: t, f: Date.now() }); }
        else if (act === 'delcom') a.coms = a.coms.filter((c) => c.id !== +b.dataset.c);
        else if (act === 'repcom') { toast('Comentario reportado a la administración (demostración).'); return; }
        else if (act === 'leer') { D.leidas.add(+b.dataset.id); }
        else if (act === 'nueva') { abrirForm(); return; }
        else if (act === 'resp') { respId = b.dataset.id; frmResp.reset(); $('#cR').textContent = '0/1000'; frmResp.querySelector('[data-e]').textContent = ''; dlgResp.showModal(); return; }
        render();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.ci) document.querySelector(`[data-act="addcom"][data-id="${e.target.dataset.ci}"]`).click(); });
    document.addEventListener('change', (e) => {
        const t = e.target;
        if (t.dataset.f) { ui[t.dataset.f] = t.value; render(); }
        else if (t.dataset.h) { ui[t.dataset.h] = t.value; render(); }
        else if (t.dataset.est) { const s = D.sol.find((x) => x.id === t.dataset.est); s.est = t.value; s.act = Date.now(); render(); }
    });
    document.addEventListener('input', (e) => { if (e.target.dataset.h === 'hq') { ui.hq = e.target.value; render('[data-h="hq"]'); } });
    document.addEventListener('submit', (e) => {
        const f = e.target.closest('[data-vf]'); if (!f) return;
        e.preventDefault();
        const v = D.votos.find((x) => x.id === +f.dataset.vf), sel = f.querySelector('input:checked');
        if (!sel) { toast('Selecciona una opción antes de votar.'); return; }
        if (v.fin <= Date.now() || v.ops.some((o) => o.v.has(U))) return;      // una sola vez, solo si está abierta
        v.ops[+sel.value].v.add(U); toast('Voto registrado. ¡Gracias por participar!'); render();
    });
    $('#admin').addEventListener('change', (e) => { admin = e.target.checked; render(); toast(admin ? 'Modo administrador de demostración activado.' : 'Modo administrador desactivado.'); });

    // ===== Formulario de sugerencias y quejas =====
    const dlg = $('#dlg'), frm = $('#frm');
    function abrirForm() { frm.reset(); limpiar(); $('#cA').textContent = '0/80'; $('#cD').textContent = '0/1000'; dlg.showModal(); }
    function limpiar() { frm.querySelectorAll('[data-e]').forEach((s) => { s.textContent = ''; }); }
    $('#cancelar').addEventListener('click', () => dlg.close());
    frm.asunto.addEventListener('input', () => { $('#cA').textContent = frm.asunto.value.length + '/80'; });
    frm.desc.addEventListener('input', () => { $('#cD').textContent = frm.desc.value.length + '/1000'; });
    frm.addEventListener('submit', (e) => {
        e.preventDefault(); if (enviando) return;
        limpiar(); const err = {}, d = Object.fromEntries(new FormData(frm)), img = frm.img.files[0];
        if (!d.tipo) err.tipo = 'Selecciona el tipo de comunicación.';
        if (!d.asunto.trim()) err.asunto = 'Escribe un asunto.'; else if (d.asunto.trim().length < 4) err.asunto = 'Mínimo 4 caracteres.';
        if (!d.desc.trim()) err.desc = 'Describe tu situación.'; else if (d.desc.trim().length < 10) err.desc = 'Mínimo 10 caracteres.';
        if (img && !CFG.tiposImg.includes(img.type)) err.img = 'Formato no válido (usa JPG, PNG o WebP).';
        else if (img && img.size > CFG.maxImg) err.img = 'La imagen supera los 2 MB.';
        for (const k in err) frm.querySelector(`[data-e="${k}"]`).textContent = err[k];
        if (Object.keys(err).length) { frm.querySelector(`[name="${Object.keys(err)[0]}"]`).focus(); return; }
        enviando = true; $('#enviar').disabled = true;                          // evita envíos duplicados
        const id = 'LX-' + String(++nSol).padStart(4, '0');
        D.sol.push({ id, uid: U, tipo: d.tipo, cat: d.cat, asunto: d.asunto.trim(), desc: d.desc.trim(), adj: img ? img.name : '', est: 'Recibida', f: Date.now(), act: Date.now(), resp: '' });
        enviando = false; $('#enviar').disabled = false; dlg.close(); ui.tab = 'sugerencias'; render();
        toast(`Solicitud ${id} registrada. La notificación externa quedó pendiente.`);
    });
    // Respuesta del administrador (demostración)
    const dlgResp = $('#dlgResp'), frmResp = $('#frmResp');
    $('#cancelarResp').addEventListener('click', () => dlgResp.close());
    frmResp.resp.addEventListener('input', () => { $('#cR').textContent = frmResp.resp.value.length + '/1000'; });
    frmResp.addEventListener('submit', (e) => {
        e.preventDefault();
        const t = frmResp.resp.value.trim(), s = D.sol.find((x) => x.id === respId);
        if (!t) { frmResp.querySelector('[data-e]').textContent = 'Escribe la respuesta.'; frmResp.resp.focus(); return; }
        if (s) { s.resp = t.slice(0, 1000); s.est = 'Respondida'; s.act = Date.now(); }
        dlgResp.close(); render(); toast('Respuesta enviada al usuario.');
    });

    // Enlace compartido (#aviso-N): abre Avisos y lleva hasta ese comunicado
    function irAHash() {
        const m = /^#aviso-(\d+)$/.exec(location.hash); if (!m) return;
        ui.tab = 'avisos'; ui.cat = ''; render();
        const e = document.getElementById('aviso-' + m[1]); if (e) e.scrollIntoView({ block: 'center' });
    }
    addEventListener('hashchange', irAHash);

    // ===== Entrada y salida (cortina), fondo de red y foco de luz: igual que el resto de LIBREX =====
    const raiz = document.documentElement, foco = $('#cursorSpotlight'), cortina = $('#pageCurtain');
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function irA(url, el) {
        const r = el ? el.getBoundingClientRect() : null;
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', (r ? r.left + r.width / 2 : innerWidth / 2) + 'px');
        cortina.style.setProperty('--cy', (r ? r.top + r.height / 2 : innerHeight / 2) + 'px');
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, reducir ? 0 : 900);
    }
    $('#comVolver').addEventListener('click', (e) => irA(CFG.inicio, e.currentTarget));
    addEventListener('pageshow', (e) => { if (e.persisted) { cortina.classList.remove('is-closing'); document.body.classList.remove('is-leaving'); } });
    addEventListener('mousemove', (e) => {
        NexoRed.puntero(e.clientX, e.clientY);
        foco.style.setProperty('--mx', e.clientX + 'px'); foco.style.setProperty('--my', e.clientY + 'px'); foco.classList.add('is-active');
    }, { passive: true });
    raiz.addEventListener('mouseleave', () => { NexoRed.puntero(null, null); foco.classList.remove('is-active'); });
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));

    render();
    irAHash();
})();

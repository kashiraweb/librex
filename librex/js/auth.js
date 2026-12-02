/* LIBREX — pantalla de acceso: pestañas, validación, envío al servidor y dinámica visual */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vincula el resto del proyecto) =====
    const NEXO_CONFIG = {
        inicio: '../index.html',   // portada (botón "Portada" y tecla Esc)
        destino: 'inicio.html',    // pantalla tras iniciar sesión o registrarse
        usuario: 'prueba123',      // único usuario permitido (sin base de datos)
        clave: '123456789',        // única contraseña permitida
        sesionKey: 'librex_sesion',// clave donde se recuerda la sesión en el navegador
        minimoMs: 600,             // tiempo mínimo de la animación de carga
        avisoMs: 3200              // cuánto dura visible el aviso
    };

    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tarjeta = $('cardTilt');
    const foco = $('cursorSpotlight');
    const cortina = $('pageCurtain');
    const burbujas = [...document.querySelectorAll('.bubble-anchor')];
    const aviso = $('authToast');
    const avisoTexto = $('authToastText');
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

    // ===== 1. Entrada y salida con cortina circular =====
    function irA(url, x, y) {
        document.body.classList.add('is-leaving');
        cortina.style.setProperty('--cx', (x ?? innerWidth / 2) + 'px');
        cortina.style.setProperty('--cy', (y ?? innerHeight / 2) + 'px');
        cortina.classList.add('is-closing');
        setTimeout(() => { location.href = url; }, reducir ? 0 : 900);
    }
    addEventListener('load', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            cortina.classList.remove('is-closing');
            $('floatingActivityLayer').classList.add('is-active');
        }));
        if (matchMedia('(hover: hover)').matches) $('loginUsername').focus({ preventScroll: true });
    });
    // pageshow: al volver con el botón "atrás" del navegador la cortina no debe quedar cerrada
    addEventListener('pageshow', (e) => { if (e.persisted) { cortina.classList.remove('is-closing'); document.body.classList.remove('is-leaving'); ocupado = false; } });

    $('backBtn').addEventListener('click', (e) => {
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        irA(NEXO_CONFIG.inicio, r.left + r.width / 2, r.top + r.height / 2);
    });
    addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        else irA(NEXO_CONFIG.inicio);
    });

    // ===== 2. Puntero: foco de luz, red de nodos, burbujas y tarjeta 3D =====
    burbujas.forEach((b) => b.style.setProperty('translate', '0px 0px'));
    function mover(x, y) {
        NexoRed.puntero(x, y);
        const nx = (x / innerWidth - 0.5) * 2, ny = (y / innerHeight - 0.5) * 2;
        foco.style.setProperty('--mx', x + 'px');
        foco.style.setProperty('--my', y + 'px');
        foco.classList.add('is-active');
        burbujas.forEach((b) => {
            const f = parseFloat(b.dataset.parallax || '12');
            b.style.translate = `${nx * f}px ${ny * f * 0.75}px`;
        });
        // la tarjeta se queda quieta mientras se escribe en ella
        const escribiendo = tarjeta.contains(document.activeElement);
        tilt.ty = escribiendo ? 0 : nx * 3.5;
        tilt.tx = escribiendo ? 0 : -ny * 3.5;
    }
    function soltar() {
        NexoRed.puntero(null, null);
        tilt.tx = tilt.ty = 0;
        foco.classList.remove('is-active');
    }
    addEventListener('mousemove', (e) => mover(e.clientX, e.clientY), { passive: true });
    raiz.addEventListener('mouseleave', soltar);
    function animarTilt() {
        tilt.x += (tilt.tx - tilt.x) * 0.08;
        tilt.y += (tilt.ty - tilt.y) * 0.08;
        tarjeta.style.transform = `rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`;
        requestAnimationFrame(animarTilt);
    }
    if (!reducir) animarTilt();
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));

    // ===== 3. Pestañas Iniciar sesión / Registrarse =====
    const modos = {
        login: { tab: $('tabLoginBtn'), panel: $('loginPanel') },
        register: { tab: $('tabRegisterBtn'), panel: $('registerPanel') }
    };
    const visor = $('formsViewport');
    let modo = 'login';

    function ajustarAltura() { visor.style.height = modos[modo].panel.offsetHeight + 'px'; }
    const observador = new ResizeObserver(ajustarAltura);
    Object.values(modos).forEach((m) => observador.observe(m.panel));

    function cambiarModo(nuevo, enfocar) {
        if (nuevo === modo) return;
        modo = nuevo;
        $('authModeTabs').dataset.mode = nuevo;
        ocultarAviso();
        for (const [k, { tab, panel }] of Object.entries(modos)) {
            const activo = k === nuevo;
            tab.classList.toggle('is-active', activo);
            tab.setAttribute('aria-selected', String(activo));
            tab.tabIndex = activo ? 0 : -1;
            panel.inert = !activo;                       // el panel oculto no recibe foco con Tab
            panel.classList.toggle('is-active', activo);
            panel.classList.toggle('is-inactive', !activo && k === 'register');
            panel.classList.toggle('is-inactive-left', !activo && k === 'login');
        }
        ajustarAltura();
        const logoCard = document.querySelector('.card-logo-box');
        logoCard.classList.remove('is-pulsing'); void logoCard.offsetWidth; logoCard.classList.add('is-pulsing');
        if (enfocar) modos[nuevo].panel.querySelector('input').focus({ preventScroll: true });
    }
    modos.login.tab.addEventListener('click', () => cambiarModo('login', true));
    modos.register.tab.addEventListener('click', () => cambiarModo('register', true));
    $('goToRegisterLink').addEventListener('click', () => cambiarModo('register', true));
    $('goToLoginLink').addEventListener('click', () => cambiarModo('login', true));
    $('authModeTabs').addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            const nuevo = modo === 'login' ? 'register' : 'login';
            cambiarModo(nuevo, false);
            modos[nuevo].tab.focus();
        }
    });
    addEventListener('load', ajustarAltura);

    // ===== 4. Mostrar / ocultar contraseña =====
    document.querySelectorAll('.toggle-pass-btn').forEach((b) => b.addEventListener('click', () => {
        const input = $(b.dataset.target);
        const ver = input.type === 'password';
        input.type = ver ? 'text' : 'password';
        b.classList.toggle('is-revealed', ver);
        b.setAttribute('aria-pressed', String(ver));
    }));

    // ===== 5. Validación en línea =====
    const reglas = {
        loginUsername: (v) => v ? '' : 'Escribe tu nombre de usuario.',
        loginPassword: (v) => v ? '' : 'Escribe tu contraseña.',
        regUsername: (v) => !v ? 'Elige un nombre de usuario.'
            : v.length < 3 ? 'Mínimo 3 caracteres.'
            : !/^[A-Za-z0-9._]+$/.test(v) ? 'Usa letras sin tilde, números, punto o guion bajo.' : '',
        regPassword: (v) => !v ? 'Crea una contraseña.' : v.length < 6 ? 'Mínimo 6 caracteres.' : '',
        regConfirmPassword: (v) => !v ? 'Confirma tu contraseña.' : v !== $('regPassword').value ? 'Las contraseñas no coinciden.' : ''
    };
    const sinRecortar = new Set(['loginPassword', 'regPassword', 'regConfirmPassword']);
    const tocados = new Set();

    function validar(id, mostrar) {
        const input = $(id);
        const valor = sinRecortar.has(id) ? input.value : input.value.trim();
        const msg = reglas[id](valor);
        const caja = input.closest('.field-wrap');
        $(id + 'Err').textContent = msg;
        caja.classList.toggle('is-invalid', Boolean(msg) && mostrar);
        caja.classList.toggle('is-valid', !msg && valor !== '');
        input.setAttribute('aria-invalid', String(Boolean(msg) && mostrar));
        return !msg;
    }
    Object.keys(reglas).forEach((id) => {
        const input = $(id);
        input.addEventListener('blur', () => { tocados.add(id); validar(id, true); });
        input.addEventListener('input', () => {
            if (tocados.has(id)) validar(id, true);
            if (id === 'regPassword') {
                actualizarFuerza(input.value);
                if ($('regConfirmPassword').value) validar('regConfirmPassword', tocados.has('regConfirmPassword'));
            }
        });
    });

    const medidor = $('strengthMeter');
    const etiquetas = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];
    function actualizarFuerza(p) {
        let n = 0;
        if (p.length >= 8) n++;
        if (/[a-z]/.test(p) && /[A-Z]/.test(p)) n++;
        if (/\d/.test(p)) n++;
        if (/[^A-Za-z0-9]/.test(p)) n++;
        const nivel = p ? Math.max(1, n) : 0;
        medidor.dataset.level = String(nivel);
        $('strengthLabel').textContent = etiquetas[nivel];
    }

    // ===== 6. Avisos y envío al servidor =====
    let temporizador = null;
    function mostrarAviso(texto, tipo) {
        avisoTexto.textContent = texto;
        aviso.dataset.type = tipo;
        aviso.classList.add('is-visible');
        clearTimeout(temporizador);
        temporizador = setTimeout(ocultarAviso, NEXO_CONFIG.avisoMs);
    }
    function ocultarAviso() { aviso.classList.remove('is-visible'); }

    function sacudir() {
        visor.classList.remove('is-shaking'); void visor.offsetWidth; visor.classList.add('is-shaking');
    }

    // Acceso local (sin servidor ni base de datos): solo vale el usuario y la contraseña de NEXO_CONFIG.
    // Devuelve { ok, datos } con la misma forma que antes, así el resto del flujo no cambia.
    async function llamar(ruta, cuerpo) {
        if (ruta === '/login') {
            const bien = String(cuerpo.username).trim().toLowerCase() === NEXO_CONFIG.usuario
                && cuerpo.password === NEXO_CONFIG.clave;
            if (!bien) return { ok: false, datos: { error: 'Usuario o contraseña incorrectos.' } };
            try { localStorage.setItem(NEXO_CONFIG.sesionKey, NEXO_CONFIG.usuario); } catch { /* sin almacenamiento */ }
            return { ok: true, datos: { usuario: { username: NEXO_CONFIG.usuario } } };
        }
        return { ok: false, datos: { error: 'El registro no está disponible por el momento.' } };
    }

    // El servidor indica qué campo falló ("username" / "password"); aquí se traduce al input del formulario activo
    function marcarCampo(id, msg) {
        const input = $(id);
        $(id + 'Err').textContent = msg;
        input.closest('.field-wrap').classList.add('is-invalid');
        input.closest('.field-wrap').classList.remove('is-valid');
        input.setAttribute('aria-invalid', 'true');
        tocados.add(id);
        input.focus();
    }

    let ocupado = false;
    function enviar(e, { ids, ruta, cuerpo, campos, mensajeOk }) {
        e.preventDefault();
        if (ocupado) return;
        let primero = null;
        ids.forEach((id) => { tocados.add(id); if (!validar(id, true) && !primero) primero = $(id); });
        if (primero) { primero.focus(); sacudir(); mostrarAviso('Revisa los campos marcados.', 'error'); return; }

        ocupado = true;
        const boton = e.currentTarget.querySelector('.btn-auth-submit');
        const r = boton.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        boton.classList.add('is-loading');
        mostrarAviso('Conectando nodo seguro...', 'info');
        NexoRed.onda(cx, cy, r.width * 0.3);

        const inicio = Date.now();
        llamar(ruta, cuerpo()).then(({ ok, datos }) => {
            setTimeout(() => {
                boton.classList.remove('is-loading');
                if (!ok) {
                    ocupado = false;
                    sacudir();
                    if (datos.campo && campos[datos.campo]) marcarCampo(campos[datos.campo], datos.error);
                    mostrarAviso(datos.error || 'No se pudo completar la solicitud.', 'error');
                    return;
                }
                mostrarAviso(mensajeOk(datos.usuario.username), 'ok');
                NexoRed.onda(cx, cy, 30);
                setTimeout(() => irA(NEXO_CONFIG.destino, cx, cy), 900);
            }, Math.max(0, NEXO_CONFIG.minimoMs - (Date.now() - inicio)));
        });
    }
    $('loginForm').addEventListener('submit', (e) => enviar(e, {
        ids: ['loginUsername', 'loginPassword'],
        ruta: '/login',
        cuerpo: () => ({ username: $('loginUsername').value.trim(), password: $('loginPassword').value }),
        campos: { username: 'loginUsername', password: 'loginPassword' },
        mensajeOk: (u) => `Bienvenido de nuevo, ${u}. Conectando al mercado...`
    }));
    // Registro desactivado por ahora: solo existe el usuario de prueba
    $('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sacudir();
        mostrarAviso('El registro no está disponible por el momento.', 'error');
    });
})();

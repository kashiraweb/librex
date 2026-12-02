/* LIBREX — interacciones de la pantalla de bienvenida */
(function () {
    'use strict';

    // ===== CONFIGURACIÓN (aquí se vinculará el resto del proyecto) =====
    const NEXO_CONFIG = {
        destino: 'pages/auth.html',      // siguiente pantalla: acceso / registro
        frases: [                          // frases rotativas bajo el eslogan
            'Conectando oportunidades.',
            'Compra y vende cerca de ti.',
            'Cada vecino, un comerciante.',
            'Tu comunidad, tu mercado.'
        ],
        cadaMs: 3800,
        mensajes: ['Sincronizando nodos de comercio...', 'Conexión comunitaria lista'],
        esperaMs: 950
    };

    const $ = (id) => document.getElementById(id);
    const raiz = document.documentElement;
    const escenario = $('logoParallaxStage');
    const logo = escenario.querySelector('.logo-float-wrapper');
    const boton = $('enterMarketBtn');
    const envoltura = boton.parentElement;
    const anillos = [$('pulseRingPrimary'), $('pulseRingSecondary')];
    const feedback = $('syncFeedback');
    const textoSync = $('syncText');
    const foco = $('cursorSpotlight');
    const cortina = $('pageCurtain');
    const rotador = $('sloganRotator');
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

    // ===== 1. Puntero: paralaje del logo, foco de luz y red de nodos =====
    function moverPuntero(x, y) {
        NexoRed.puntero(x, y);
        tilt.ty = (x / innerWidth - 0.5) * 14;
        tilt.tx = -(y / innerHeight - 0.5) * 14;
        foco.style.setProperty('--mx', x + 'px');
        foco.style.setProperty('--my', y + 'px');
        foco.classList.add('is-active');
    }
    function soltarPuntero() {
        NexoRed.puntero(null, null);
        tilt.tx = tilt.ty = 0;
        foco.classList.remove('is-active');
        envoltura.style.removeProperty('--btn-x');
        envoltura.style.removeProperty('--btn-y');
    }
    addEventListener('mousemove', (e) => moverPuntero(e.clientX, e.clientY), { passive: true });
    addEventListener('touchmove', (e) => e.touches[0] && moverPuntero(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    addEventListener('touchend', soltarPuntero);
    raiz.addEventListener('mouseleave', soltarPuntero);

    // Botón magnético: se acerca suavemente al cursor cuando está cerca
    addEventListener('mousemove', (e) => {
        if (reducir) return;
        const r = boton.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const cerca = Math.hypot(dx, dy) < 140;
        envoltura.style.setProperty('--btn-x', cerca ? dx * 0.18 + 'px' : '0px');
        envoltura.style.setProperty('--btn-y', cerca ? dy * 0.28 + 'px' : '0px');
    }, { passive: true });

    function animarTilt() {
        tilt.x += (tilt.tx - tilt.x) * 0.08;
        tilt.y += (tilt.ty - tilt.y) * 0.08;
        escenario.style.transform =
            `rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg) translate3d(${(tilt.y * 0.65).toFixed(2)}px, ${(-tilt.x * 0.65).toFixed(2)}px, 0)`;
        requestAnimationFrame(animarTilt);
    }
    if (!reducir) animarTilt();

    // ===== 2. Frases rotativas =====
    const frases = NEXO_CONFIG.frases.map((t, i) => {
        const p = document.createElement('p');
        p.className = 'slogan-secondary' + (i === 0 ? ' is-current' : '');
        p.textContent = t;
        rotador.appendChild(p);
        return p;
    });
    let actual = 0;
    if (!reducir) setInterval(() => {
        if (document.hidden) return;
        frases[actual].classList.remove('is-current');
        actual = (actual + 1) % frases.length;
        frases[actual].classList.add('is-current');
    }, NEXO_CONFIG.cadaMs);

    // ===== 3. Clic en el logo: onda de red desde su centro =====
    logo.addEventListener('click', () => {
        const r = logo.getBoundingClientRect();
        NexoRed.onda(r.left + r.width / 2, r.top + r.height / 2, r.width * 0.3);
    });

    // ===== 4. Clic en "A comerciar": ondas, sincronización y salida =====
    let ocupado = false;
    boton.addEventListener('click', () => {
        if (ocupado) return;
        ocupado = true;
        const r = boton.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

        anillos.forEach((a) => { a.classList.remove('is-pulsing'); void a.offsetWidth; a.classList.add('is-pulsing'); });
        NexoRed.onda(cx, cy, r.width * 0.4);
        boton.classList.add('is-syncing');
        textoSync.textContent = NEXO_CONFIG.mensajes[0];
        feedback.classList.add('is-visible');

        setTimeout(() => {
            textoSync.textContent = NEXO_CONFIG.mensajes[1];
            boton.classList.remove('is-syncing');
            NexoRed.onda(cx, cy, 30);

            if (NEXO_CONFIG.destino) {
                cortina.style.setProperty('--cx', cx + 'px');
                cortina.style.setProperty('--cy', cy + 'px');
                cortina.classList.add('is-closing');
                setTimeout(() => { location.href = NEXO_CONFIG.destino; }, 950);
            } else {
                // Sin destino configurado todavía: el mensaje se retira y el botón vuelve a estar activo
                setTimeout(() => { feedback.classList.remove('is-visible'); ocupado = false; }, 1800);
            }
        }, NEXO_CONFIG.esperaMs);
    });

    // ===== 5. Ahorro: pausa animaciones CSS con la pestaña oculta =====
    document.addEventListener('visibilitychange', () => raiz.classList.toggle('is-paused', document.hidden));
})();

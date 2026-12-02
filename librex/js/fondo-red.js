/* LIBREX — fondo de red de nodos (canvas). API: NexoRed.puntero(x, y), NexoRed.onda(x, y, r) */
window.NexoRed = (function () {
    'use strict';
    const canvas = document.getElementById('nexusCanvas');
    const ctx = canvas.getContext('2d');
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cfg = { densidad: 17500, min: 30, max: 80, enlace: 150, vel: 0.22,
                  colores: ['0,229,255', '0,102,255', '128,243,255'] };
    const puntero = { x: null, y: null, radio: 185 };
    let w = 0, h = 0, nodos = [], ondas = [], corriendo = true;

    class Nodo {
        constructor() {
            this.x = Math.random() * w; this.y = Math.random() * h;
            this.vx = (Math.random() - 0.5) * cfg.vel * 2; this.vy = (Math.random() - 0.5) * cfg.vel * 2;
            this.r = Math.random() * 1.65 + 0.65;
            this.c = cfg.colores[Math.floor(Math.random() * cfg.colores.length)];
            this.a = Math.random() * 0.45 + 0.18;
            this.fase = Math.random() * Math.PI * 2; this.ritmo = Math.random() * 0.016 + 0.006;
        }
        actualizar() {
            this.x += this.vx; this.y += this.vy;
            if (this.x < 0 || this.x > w) this.vx *= -1;
            if (this.y < 0 || this.y > h) this.vy *= -1;
            this.fase += this.ritmo;
            let alfa = this.a + Math.sin(this.fase) * 0.12;
            if (puntero.x !== null) {
                const dx = puntero.x - this.x, dy = puntero.y - this.y, d = Math.hypot(dx, dy);
                if (d < puntero.radio && d > 0) {
                    const f = (puntero.radio - d) / puntero.radio;
                    this.x += dx / d * f * 0.38; this.y += dy / d * f * 0.38; alfa += f * 0.25;
                }
            }
            for (const o of ondas) {
                const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy), b = Math.abs(d - o.r);
                if (b < 38 && d > 0) {
                    const f = (1 - b / 38) * o.a * 1.35;
                    this.x += dx / d * f; this.y += dy / d * f; alfa += f * 0.55;
                }
            }
            ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${this.c},${Math.max(0.06, Math.min(0.88, alfa))})`; ctx.fill();
        }
    }

    function linea(x1, y1, x2, y2, alfa, grosor) {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.strokeStyle = `rgba(0,229,255,${alfa})`; ctx.lineWidth = grosor; ctx.stroke();
    }

    function enlaces() {
        for (let i = 0; i < nodos.length; i++) {
            const a = nodos[i];
            for (let j = i + 1; j < nodos.length; j++) {
                const b = nodos[j], d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d < cfg.enlace) linea(a.x, a.y, b.x, b.y, (1 - d / cfg.enlace) * 0.15, 0.7);
            }
            if (puntero.x !== null) {
                const d = Math.hypot(a.x - puntero.x, a.y - puntero.y);
                if (d < puntero.radio) linea(a.x, a.y, puntero.x, puntero.y, (1 - d / puntero.radio) * 0.32, 0.85);
            }
        }
    }

    function dibujarOndas() {
        for (let i = ondas.length - 1; i >= 0; i--) {
            const o = ondas[i]; o.r += 7.5; o.a *= 0.962;
            if (o.a <= 0.015) { ondas.splice(i, 1); continue; }
            ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0,229,255,${o.a * 0.38})`; ctx.lineWidth = 1.4; ctx.stroke();
        }
    }

    function ajustar() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = innerWidth; h = innerHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const n = Math.max(cfg.min, Math.min(cfg.max, Math.floor(w * h / cfg.densidad)));
        nodos = Array.from({ length: n }, () => new Nodo());
        if (reducir) cuadro();
    }

    function cuadro() {
        ctx.clearRect(0, 0, w, h);
        nodos.forEach(n => n.actualizar());
        enlaces(); dibujarOndas();
    }

    function bucle() {
        if (!corriendo) return;
        cuadro();
        if (!reducir) requestAnimationFrame(bucle);
    }

    // Se detiene cuando la pestaña no está visible (ahorra batería)
    document.addEventListener('visibilitychange', () => {
        corriendo = !document.hidden;
        if (corriendo) bucle();
    });
    addEventListener('resize', ajustar);
    ajustar(); bucle();

    return {
        puntero(x, y) { puntero.x = x; puntero.y = y; },
        onda(x, y, r) { ondas.push({ x, y, r: r || 20, a: 0.95 }); if (reducir) cuadro(); }
    };
})();

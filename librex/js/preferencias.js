/* LIBREX — preferencias globales: aplica accesibilidad y efectos en cualquier pantalla. Cargar en el <head> de cada página. */
window.LibrePrefs = (function () {
    'use strict';
    const LLAVE = 'librex-prefs', raiz = document.documentElement;

    function aplicar(p) {
        if (!p) return;
        raiz.dataset.cfgTexto = p.texto || 'normal';
        raiz.dataset.cfgContraste = p.contraste ? 'alto' : 'normal';
        raiz.dataset.cfgMovimiento = p.movimiento ? 'reducido' : 'normal';
        raiz.dataset.cfgEfectos = p.efectos === false ? 'no' : 'si';
    }
    function leer() { try { return JSON.parse(localStorage.getItem(LLAVE)); } catch { return null; } }
    function guardar(p) { try { localStorage.setItem(LLAVE, JSON.stringify(p)); } catch { } aplicar(p); }

    aplicar(leer());
    return { aplicar, guardar, leer };
})();

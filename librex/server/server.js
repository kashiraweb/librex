// LIBREX — servidor: archivos estáticos + API de acceso + base de datos SQLite.
// Sin dependencias externas: solo Node.js >= 22.13 (usa el módulo integrado node:sqlite).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import CATALOGO from './catalogo.js';

const scrypt = promisify(crypto.scrypt);
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = Number(process.env.PORT) || 3000;
const DB_RUTA = process.env.DB_PATH || path.join(RAIZ, 'db', 'librex.db');
const COOKIE = 'librex_sid';
const SESION_DIAS = 7;
const SEGURA = process.env.NODE_ENV === 'production';   // cookie "Secure" solo detrás de HTTPS

// ===== Base de datos =====
fs.mkdirSync(path.dirname(DB_RUTA), { recursive: true });
const db = new DatabaseSync(DB_RUTA);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(path.join(RAIZ, 'db', 'schema.sql'), 'utf8'));

const q = {
    crearUsuario: db.prepare('INSERT INTO usuarios (username, password_hash) VALUES (?, ?)'),
    usuarioPorNombre: db.prepare('SELECT id, username, password_hash FROM usuarios WHERE username = ?'),
    marcarAcceso: db.prepare("UPDATE usuarios SET ultimo_acceso = datetime('now') WHERE id = ?"),
    crearSesion: db.prepare('INSERT INTO sesiones (token_hash, usuario_id, expira_en) VALUES (?, ?, ?)'),
    sesion: db.prepare(`SELECT u.id, u.username FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
                        WHERE s.token_hash = ? AND s.expira_en > datetime('now')`),
    borrarSesion: db.prepare('DELETE FROM sesiones WHERE token_hash = ?'),
    limpiarSesiones: db.prepare("DELETE FROM sesiones WHERE expira_en <= datetime('now')")
};
q.limpiarSesiones.run();
setInterval(() => q.limpiarSesiones.run(), 3600e3).unref();

// ===== Catálogo de categorías: se siembra al arrancar (añade y actualiza, nunca borra) =====
function sembrarCatalogo() {
    const cat = db.prepare(`INSERT INTO categorias (slug, nombre, descripcion, palabras, orden) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET nombre = excluded.nombre, descripcion = excluded.descripcion,
        palabras = excluded.palabras, orden = excluded.orden`);
    const catId = db.prepare('SELECT id FROM categorias WHERE slug = ?');
    const sub = db.prepare(`INSERT INTO subcategorias (categoria_id, slug, nombre, palabras, orden) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(categoria_id, slug) DO UPDATE SET nombre = excluded.nombre, palabras = excluded.palabras, orden = excluded.orden`);
    db.exec('BEGIN');
    try {
        for (const c of CATALOGO) {
            cat.run(c.slug, c.nombre, c.descripcion, c.palabras, c.orden);
            const id = catId.get(c.slug).id;
            for (const s of c.subs) sub.run(id, s.slug, s.nombre, s.palabras, s.orden);
        }
        db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
}
sembrarCatalogo();

const qCat = {
    categorias: db.prepare('SELECT id, slug, nombre, descripcion, palabras FROM categorias WHERE activa = 1 ORDER BY orden, id'),
    subcategorias: db.prepare('SELECT id, categoria_id, slug, nombre, palabras FROM subcategorias WHERE activa = 1 ORDER BY orden, id'),
    conteos: db.prepare(`SELECT categoria_id AS c, subcategoria_id AS s, COUNT(*) AS n FROM publicaciones
                         WHERE estado = 'activa' GROUP BY categoria_id, subcategoria_id`),
    categoriaPorSlug: db.prepare('SELECT id, slug, nombre FROM categorias WHERE slug = ? AND activa = 1'),
    subPorSlug: db.prepare('SELECT id, slug, nombre FROM subcategorias WHERE categoria_id = ? AND slug = ? AND activa = 1')
};

// ===== Contraseñas y sesiones =====
async function hashPassword(pass) {
    const sal = crypto.randomBytes(16);
    const h = await scrypt(pass, sal, 64);
    return `scrypt$${sal.toString('hex')}$${h.toString('hex')}`;
}
async function verificarPassword(pass, guardado) {
    const [, sal, h] = guardado.split('$');
    const calculado = await scrypt(pass, Buffer.from(sal, 'hex'), 64);
    return crypto.timingSafeEqual(calculado, Buffer.from(h, 'hex'));
}
const HASH_FALSO = await hashPassword('relleno-para-igualar-tiempos');

const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const sqlFecha = (d) => d.toISOString().slice(0, 19).replace('T', ' ');

function abrirSesion(res, usuarioId) {
    const token = crypto.randomBytes(32).toString('base64url');
    const expira = new Date(Date.now() + SESION_DIAS * 864e5);
    q.crearSesion.run(sha256(token), usuarioId, sqlFecha(expira));
    q.marcarAcceso.run(usuarioId);
    res.setHeader('Set-Cookie',
        `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESION_DIAS * 86400}${SEGURA ? '; Secure' : ''}`);
}
function tokenDe(req) {
    const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
    return m ? m[1] : null;
}
function usuarioActual(req) {
    const t = tokenDe(req);
    return t ? q.sesion.get(sha256(t)) || null : null;
}

// ===== Límite de intentos fallidos (en memoria) =====
const fallos = new Map();   // clave -> { n, hasta }
const MAX_FALLOS = 8, BLOQUEO_MS = 10 * 60e3;
function bloqueado(clave) {
    const f = fallos.get(clave);
    if (!f) return false;
    if (Date.now() > f.hasta) { fallos.delete(clave); return false; }
    return f.n >= MAX_FALLOS;
}
function registrarFallo(clave) {
    const f = fallos.get(clave) || { n: 0, hasta: 0 };
    f.n++; f.hasta = Date.now() + BLOQUEO_MS;
    fallos.set(clave, f);
}

// ===== Validación (mismas reglas que el formulario) =====
function validarUsername(v) {
    if (typeof v !== 'string' || !v.trim()) return 'Elige un nombre de usuario.';
    if (v.length < 3) return 'Mínimo 3 caracteres.';
    if (v.length > 20) return 'Máximo 20 caracteres.';
    if (!/^[A-Za-z0-9._]+$/.test(v)) return 'Usa letras sin tilde, números, punto o guion bajo.';
    return '';
}
function validarPassword(v) {
    if (typeof v !== 'string' || !v) return 'Crea una contraseña.';
    if (v.length < 6) return 'Mínimo 6 caracteres.';
    if (v.length > 128) return 'Máximo 128 caracteres.';
    return '';
}

// ===== Utilidades HTTP =====
function responder(res, estado, datos) {
    const cuerpo = JSON.stringify(datos);
    res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(cuerpo);
}
function leerJson(req) {
    return new Promise((ok, mal) => {
        if (!(req.headers['content-type'] || '').startsWith('application/json')) return mal({ estado: 415, error: 'Formato no admitido.' });
        let n = 0; const trozos = [];
        req.on('data', (c) => {
            n += c.length;
            if (n > 10_000) { mal({ estado: 413, error: 'Solicitud demasiado grande.' }); req.destroy(); }
            else trozos.push(c);
        });
        req.on('end', () => {
            try { ok(JSON.parse(Buffer.concat(trozos).toString('utf8')) || {}); }
            catch { mal({ estado: 400, error: 'JSON no válido.' }); }
        });
        req.on('error', () => mal({ estado: 400, error: 'Solicitud no válida.' }));
    });
}

// ===== API =====
const rutas = {
    'POST /api/registro': async (req, res) => {
        const { username, password } = await leerJson(req);
        let error = validarUsername(username);
        if (error) return responder(res, 422, { error, campo: 'username' });
        error = validarPassword(password);
        if (error) return responder(res, 422, { error, campo: 'password' });
        const nombre = username.trim();
        try {
            const r = q.crearUsuario.run(nombre, await hashPassword(password));
            abrirSesion(res, Number(r.lastInsertRowid));
            responder(res, 201, { usuario: { username: nombre } });
        } catch (e) {
            if (/UNIQUE/i.test(String(e.message))) return responder(res, 409, { error: 'Ese nombre de usuario ya existe.', campo: 'username' });
            throw e;
        }
    },
    'POST /api/login': async (req, res) => {
        const { username, password } = await leerJson(req);
        if (typeof username !== 'string' || typeof password !== 'string' || !username || !password)
            return responder(res, 422, { error: 'Escribe tu usuario y contraseña.' });
        const clave = `${req.socket.remoteAddress}|${username.toLowerCase()}`;
        if (bloqueado(clave)) return responder(res, 429, { error: 'Demasiados intentos. Espera unos minutos.' });
        const u = q.usuarioPorNombre.get(username.trim());
        const ok = await verificarPassword(password, u ? u.password_hash : HASH_FALSO);   // siempre calcula: no revela si el usuario existe
        if (!u || !ok) { registrarFallo(clave); return responder(res, 401, { error: 'Usuario o contraseña incorrectos.' }); }
        fallos.delete(clave);
        abrirSesion(res, u.id);
        responder(res, 200, { usuario: { username: u.username } });
    },
    'POST /api/logout': async (req, res) => {
        const t = tokenDe(req);
        if (t) q.borrarSesion.run(sha256(t));
        res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
        responder(res, 200, { ok: true });
    },
    'GET /api/yo': async (req, res) => {
        const u = usuarioActual(req);
        if (!u) return responder(res, 401, { error: 'Sin sesión.' });
        responder(res, 200, { usuario: { username: u.username } });
    },

    // Árbol completo de categorías con contadores reales (solo publicaciones activas)
    'GET /api/categorias': async (req, res) => {
        if (!usuarioActual(req)) return responder(res, 401, { error: 'Sin sesión.' });
        const porCat = new Map(), porSub = new Map();
        let total = 0;
        for (const r of qCat.conteos.all()) {
            porCat.set(r.c, (porCat.get(r.c) || 0) + r.n);
            if (r.s != null) porSub.set(r.s, r.n);
            total += r.n;
        }
        const subs = qCat.subcategorias.all();
        const categorias = qCat.categorias.all().map((c) => ({
            slug: c.slug, nombre: c.nombre, descripcion: c.descripcion, palabras: c.palabras,
            total: porCat.get(c.id) || 0,
            subcategorias: subs.filter((s) => s.categoria_id === c.id).map((s) => ({
                slug: s.slug, nombre: s.nombre, palabras: s.palabras, total: porSub.get(s.id) || 0
            }))
        }));
        responder(res, 200, { categorias, total });
    },

    // Publicaciones activas de una categoría o subcategoría (?categoria=&sub=&orden=&min=&max=&pagina=&limite=)
    'GET /api/publicaciones': async (req, res) => {
        if (!usuarioActual(req)) return responder(res, 401, { error: 'Sin sesión.' });
        const p = new URL(req.url, 'http://localhost').searchParams;
        const cat = qCat.categoriaPorSlug.get(p.get('categoria') || '');
        if (!cat) return responder(res, 404, { error: 'Categoría no disponible.' });
        let sub = null;
        if (p.get('sub')) {
            sub = qCat.subPorSlug.get(cat.id, p.get('sub'));
            if (!sub) return responder(res, 404, { error: 'Subcategoría no disponible.' });
        }
        const ORDEN = {
            recientes: 'p.creado_en DESC, p.id DESC', antiguos: 'p.creado_en ASC, p.id ASC',
            precio_asc: 'p.precio ASC, p.id DESC', precio_desc: 'p.precio DESC, p.id DESC'
        };
        const orden = ORDEN[p.get('orden')] || ORDEN.recientes;
        const limite = Math.min(48, Math.max(1, parseInt(p.get('limite'), 10) || 24));
        const pagina = Math.max(1, parseInt(p.get('pagina'), 10) || 1);

        const donde = ["p.estado = 'activa'", sub ? 'p.subcategoria_id = ?' : 'p.categoria_id = ?'];
        const args = [sub ? sub.id : cat.id];
        const min = p.get('min') !== null && p.get('min') !== '' ? Number(p.get('min')) : NaN;
        const max = p.get('max') !== null && p.get('max') !== '' ? Number(p.get('max')) : NaN;
        if (Number.isFinite(min) && min >= 0) { donde.push('p.precio >= ?'); args.push(min); }
        if (Number.isFinite(max) && max >= 0) { donde.push('p.precio <= ?'); args.push(max); }

        const filtro = donde.join(' AND ');
        const total = db.prepare(`SELECT COUNT(*) AS n FROM publicaciones p WHERE ${filtro}`).get(...args).n;
        const items = db.prepare(`
            SELECT p.id, p.titulo, p.precio, p.moneda, p.creado_en, u.username AS vendedor,
                   c.slug AS cat_slug, c.nombre AS cat_nombre, s.slug AS sub_slug, s.nombre AS sub_nombre
            FROM publicaciones p
            JOIN usuarios u ON u.id = p.usuario_id
            JOIN categorias c ON c.id = p.categoria_id
            LEFT JOIN subcategorias s ON s.id = p.subcategoria_id
            WHERE ${filtro} ORDER BY ${orden} LIMIT ${limite} OFFSET ${(pagina - 1) * limite}`).all(...args)
            .map((r) => ({
                id: r.id, titulo: r.titulo, precio: r.precio, moneda: r.moneda, creado_en: r.creado_en, vendedor: r.vendedor,
                categoria: { slug: r.cat_slug, nombre: r.cat_nombre },
                subcategoria: r.sub_slug ? { slug: r.sub_slug, nombre: r.sub_nombre } : null
            }));
        responder(res, 200, { total, pagina, limite, items });
    }
};

// ===== Archivos estáticos (lista blanca: nunca se sirve server/, db/ ni package.json) =====
const TIPOS = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
    '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8'
};
const PUBLICO = ['css', 'js', 'pages', 'img', 'assets', 'fonts'];

function servirEstatico(req, res, ruta) {
    if (ruta === '/') ruta = '/index.html';
    const partes = ruta.split('/').filter(Boolean);
    if (ruta !== '/index.html' && !PUBLICO.includes(partes[0])) return responder(res, 404, { error: 'No encontrado.' });
    const archivo = path.normalize(path.join(RAIZ, ...partes));
    if (!archivo.startsWith(RAIZ + path.sep)) return responder(res, 403, { error: 'Prohibido.' });
    fs.stat(archivo, (err, st) => {
        if (err || !st.isFile()) return responder(res, 404, { error: 'No encontrado.' });
        res.writeHead(200, {
            'Content-Type': TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
            'Content-Length': st.size,
            'Cache-Control': 'no-cache'
        });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(archivo).pipe(res);
    });
}

const servidor = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    const { pathname } = new URL(req.url, 'http://localhost');
    try {
        if (pathname.startsWith('/api/')) {
            const h = rutas[`${req.method} ${pathname}`];
            return h ? await h(req, res) : responder(res, 404, { error: 'No encontrado.' });
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') return responder(res, 405, { error: 'Método no permitido.' });
        servirEstatico(req, res, decodeURIComponent(pathname));
    } catch (e) {
        if (e && e.estado) return responder(res, e.estado, { error: e.error });
        console.error(e);
        if (!res.headersSent) responder(res, 500, { error: 'Error interno del servidor.' });
    }
});

servidor.listen(PUERTO, () => {
    console.log(`LIBREX en  http://localhost:${PUERTO}`);
    console.log(`Base de datos: ${DB_RUTA}`);
});

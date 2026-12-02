-- LIBREX — esquema de la base de datos (SQLite)
-- Se aplica automáticamente al iniciar el servidor; es seguro ejecutarlo varias veces.

CREATE TABLE IF NOT EXISTS usuarios (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    username       TEXT    NOT NULL UNIQUE COLLATE NOCASE   -- "Ana" y "ana" son el mismo usuario
                   CHECK (length(username) BETWEEN 3 AND 20),
    password_hash  TEXT    NOT NULL,                        -- scrypt$sal$hash (nunca la contraseña en claro)
    creado_en      TEXT    NOT NULL DEFAULT (datetime('now')),
    ultimo_acceso  TEXT
);

CREATE TABLE IF NOT EXISTS sesiones (
    token_hash  TEXT    PRIMARY KEY,                        -- SHA-256 del token; el token real solo vive en la cookie
    usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    creada_en   TEXT    NOT NULL DEFAULT (datetime('now')),
    expira_en   TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_expira  ON sesiones(expira_en);

-- ===== Categorías y publicaciones =====
-- El catálogo (categorias / subcategorias) lo siembra server/catalogo.js al arrancar: añade y actualiza, nunca borra.
CREATE TABLE IF NOT EXISTS categorias (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    slug         TEXT    NOT NULL UNIQUE,
    nombre       TEXT    NOT NULL,
    descripcion  TEXT    NOT NULL DEFAULT '',
    palabras     TEXT    NOT NULL DEFAULT '',            -- términos relacionados para el buscador
    orden        INTEGER NOT NULL DEFAULT 0,
    activa       INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1))
);

CREATE TABLE IF NOT EXISTS subcategorias (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria_id  INTEGER NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
    slug          TEXT    NOT NULL,
    nombre        TEXT    NOT NULL,
    palabras      TEXT    NOT NULL DEFAULT '',
    orden         INTEGER NOT NULL DEFAULT 0,
    activa        INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    UNIQUE (categoria_id, slug)
);

-- Publicaciones: los contadores de categorías se calculan en vivo contando las de estado 'activa',
-- así nunca quedan desfasados al publicar, pausar, vender o eliminar.
CREATE TABLE IF NOT EXISTS publicaciones (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id       INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo           TEXT    NOT NULL CHECK (length(titulo) BETWEEN 3 AND 120),
    descripcion      TEXT    NOT NULL DEFAULT '',
    precio           REAL    NOT NULL CHECK (precio >= 0),
    moneda           TEXT    NOT NULL DEFAULT 'USD',
    estado           TEXT    NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'pausada', 'vendida')),
    categoria_id     INTEGER NOT NULL REFERENCES categorias(id),
    subcategoria_id  INTEGER REFERENCES subcategorias(id),
    creado_en        TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_publicaciones_cat    ON publicaciones(categoria_id, estado);
CREATE INDEX IF NOT EXISTS idx_publicaciones_sub    ON publicaciones(subcategoria_id, estado);
CREATE INDEX IF NOT EXISTS idx_publicaciones_vend   ON publicaciones(usuario_id);

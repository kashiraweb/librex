# LIBREX — Configuración

Pantalla vinculada al resto de LIBREX: se abre desde "Configuración" en el menú de Inicio, exige sesión y tiene botón "Volver al inicio".

## Archivos

```
pages/configuracion.html   Pantalla
css/configuracion.css      Estilos del módulo (prefijo cfg-)
css/accesibilidad.css      GLOBAL: texto, contraste, movimiento y efectos (cargado en todas las pantallas)
js/configuracion.js        Lógica del módulo
js/preferencias.js         GLOBAL: aplica las preferencias en cualquier pantalla (cargado en todas)
```

## Modo demo

`MODO_DEMO = true` en `configuracion.js` muestra datos de ejemplo (sesiones, usuario bloqueado, historial)
solo para ver el diseño, igual que Mis compras. Los cambios se guardan en el navegador para poder probar la persistencia.

- Contraseña actual de ejemplo: `LibreX2026`.
- Para eliminar o desactivar la cuenta en la demo se pide esa misma contraseña.

## Cómo conectarlo al servidor

1. En `CFG_CONFIG` (inicio de `configuracion.js`): ruta de ingreso, idiomas reales, campos editables y qué soporta tu servidor.
   Lo que esté en `false` no se muestra (verificación en dos pasos, correo, etc.).
2. Reemplazar los métodos del objeto `datos` por llamadas al servidor y poner `MODO_DEMO = false`:

| Método | Qué debe hacer el servidor |
|---|---|
| `obtener()` | Devolver `{ usuario, vis, notif, gen, acc, sesiones, bloqueados, integraciones, actividad }` del usuario autenticado |
| `guardar(grupo, valores)` | Validar y guardar `usuario`, `vis`, `notif`, `gen` o `acc` |
| `restablecer('notif')` | Volver a las notificaciones predeterminadas |
| `cambiarFoto(url)` | Validar y guardar la imagen (en el servidor, subir el archivo en lugar del data URL) |
| `cambiarClave(actual, nueva)` | Comprobar la actual, aplicar la política y guardar con hash. Error `{ codigo: 'clave' }` si la actual es incorrecta |
| `cerrarSesion(id)` / `cerrarOtras()` | Cerrar sesiones del propio usuario |
| `desbloquear(id)` | Usar el sistema de bloqueo que ya usa Mensajes |
| `desconectar(id)` | Revocar la integración |
| `solicitarDatos()` | Devolver `{ nombre, contenido }` solo al propietario, sin mensajes privados de otras personas |
| `desactivar(clave)` / `eliminar(clave)` | Verificar identidad y aplicar las políticas de conservación |
| `salir()` | Usar el cierre de sesión existente |

Si el servidor responde `{ codigo: 401 }`, la pantalla pide volver a iniciar sesión.

3. `css/accesibilidad.css` y `js/preferencias.js` ya se cargan en **todas** las páginas del proyecto: el tamaño de texto, el contraste, el movimiento reducido
   y los efectos del fondo se aplican en toda la plataforma. Al crear una pantalla nueva, añade ambos en su `<head>`.
4. Las pantallas ocupan todo el ancho (sin menú lateral propio); `--cfg-izq` reserva espacio si algún día se integra un menú fijo.
5. Los datos del servidor deben respetar siempre la propiedad de la cuenta: nunca confiar solo en la validación del navegador.

## Qué hace cada sección

- **Mi cuenta:** perfil, foto (valida formato, tamaño y que sea una imagen real), contraseña con requisitos en vivo.
- **Privacidad y seguridad:** información pública, sesiones, bloqueados, recomendaciones e historial.
- **Notificaciones:** 4 categorías con canales (el del navegador pide el permiso real), sonidos, silenciar y restablecer.
- **Preferencias generales:** idioma, país/departamento/ciudad, moneda (Bs), formato de fecha y efectos del fondo.
- **Accesibilidad:** tamaño de texto (vista previa en vivo), contraste, movimiento reducido y ayuda de teclado.
- **Aplicaciones y permisos:** integraciones (vacío si no hay) y permiso real de notificaciones del navegador.
- **Administración de cuenta:** descarga de datos, desactivar, eliminar (con contraseña y escribir ELIMINAR) y cerrar sesión.

Los cambios de cada formulario se guardan juntos con la barra inferior. Puedes moverte entre secciones sin perderlos.

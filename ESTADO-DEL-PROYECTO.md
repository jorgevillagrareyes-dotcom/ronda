# WardOS — estado y organización del proyecto

**Última actualización:** 10 de septiembre de 2026, por Claude (sesión de continuidad).
Este archivo es el punto de entrada: qué es cada carpeta, dónde vive el código, cómo se prueba, y cómo estoy trabajando ahora contigo de sesión en sesión. Léelo tú o cualquier IA que retome el proyecto antes de tocar nada.

## 1. Qué hay en esta carpeta (`C:\Users\jorge\Desktop\WardOS`)

| Carpeta/archivo | Qué es | Estado |
|---|---|---|
| `application/wardos-pilot/` | La aplicación real, versión 0.9.0. Único código que se ejecuta. | **Vigente** |
| `application/backups/` | Respaldos manuales antiguos (.sqlite3, .zip). | Histórico, no tocar |
| `📁 00.` a `📁 10.` (bóveda Obsidian) | Constitución, visión, ADR, roadmap, modelos de dominio. Fuente de decisiones de producto. | **Vigente**, se edita en Obsidian, no en código |
| `📁 99. Lab/WardOS Design Lab` | Maqueta de diseño adaptativo. | Solo referencia visual — nunca es base de funcionalidad (ver `CLAUDE.md`) |
| `WardOS_Project_Backup_2026-08-09/`, `wv-verify/` (si existen) | Copias antiguas de la versión 0.1.0. | **Obsoletas** — `CLAUDE.md` ya indica no usarlas como base |
| `SESION-A/B/C-2026-08-28-REPORTE.md`, `AUTOCOMPROBACIONES-2026-09-09-REPORTE.md`, `BLOQUE-LABORATORIO-CONTINUIDAD-2026-09-09.md`, `ESTADO-Y-SIGUIENTES-PASOS-2026-09-09.md`, `REPORTE-SESION-2026-09-10.md` | Bitácora de cierre de cada sesión de trabajo. | Histórico, se conservan; el más reciente manda |
| `CLAUDE.md` | Instrucciones operativas para Claude. | Vigente |
| `CLAUDE-HANDOFF-IMPLEMENTACION-2026-09-09.md` | Relevo técnico activo: alcance, límites, prioridad de UX en curso. | Vigente — léelo antes de pedir cambios grandes |

No moví ni borré nada de esto: no tengo terminal en tu computador (solo puedo leer, escribir y copiar archivos), y borrar archivos no es algo que yo haga aunque se me pida. Si quieres que archive/borre las copias obsoletas (`WardOS_Project_Backup_2026-08-09`, `wv-verify`, las bases `.sqlite3` sueltas de `data/`), dímelo y lo hacemos juntos: te doy la lista exacta y las mueves/borras tú, o lo hago con automatización de clic en tu pantalla (más lento, pero posible).

## 2. ¿GitHub? — decisión de esta sesión

Me preguntaste si GitHub es realmente la mejor opción. Mi decisión: **por ahora no**, y esto es por qué:

- `application/wardos-pilot` **ya es un repositorio git real en tu PC** (rama `main`, con historial de commits reales — el relevo cita `e07aa81` como el más reciente). Eso ya es "un proyecto" en el sentido formal, no un chat.
- Mi entorno en la nube no tiene terminal en tu computador, así que no puedo ejecutar `git` directamente ahí. Lo que hago cada sesión es: copiar el código a una copia de trabajo en la nube, trabajar con git real ahí (commits atómicos, pruebas), y al cerrar cada bloque escribir los archivos cambiados de vuelta a tu carpeta. Tu carpeta en Windows queda siempre al día — es la fuente de verdad.
- GitHub sumaría valor real (respaldo fuera de tu computador, historial accesible sin pasar por mí, útil si algún día colaboras con alguien más), pero no hay un conector de GitHub instalado en tu cuenta de Claude, así que conectarlo hoy requeriría que tú crees un token de acceso y me lo entregues, con el riesgo de manejar una credencial por chat. Eso no es necesario para que el flujo funcione bien ahora mismo.

**Si más adelante quieres GitHub** (por ejemplo como respaldo automático), lo más limpio es que tú conectes un repositorio desde tu propio GitHub Desktop o `git remote add origin ...` en tu PC — yo puedo darte los comandos exactos cuando quieras, y desde ese momento cada sesión mía también podría hacer `git push` si me das forma segura de autenticarme (por ejemplo, un conector oficial si Anthropic habilita uno).

## 3. Cómo trabajo contigo de sesión en sesión (el "proyecto", no chat)

1. Al empezar una sesión de implementación, copio `application/wardos-pilot` completo (código, migraciones, pruebas, la base `wardos.sqlite3` sintética) a una copia de trabajo en mi entorno en la nube.
2. Ahí tengo git real, Python 3.12, Node y Playwright con Chromium. Corro la línea base de pruebas antes de tocar código.
3. Implemento en incrementos pequeños, cada uno con commit atómico y pruebas reales (no solo "debería funcionar").
4. Al cerrar cada bloque, escribo los archivos cambiados de vuelta a tu carpeta real y te dejo un reporte (`REPORTE-SESION-*.md`) con lo hecho, las pruebas ejecutadas y lo que falta.
5. Este archivo (`ESTADO-DEL-PROYECTO.md`) se actualiza para reflejar el estado real, así cualquier sesión nueva —tuya o mía— entiende el contexto sin repetir todo desde cero.

## 4. Estado técnico actual (10-sep-2026)

- Código vigente: `application/wardos-pilot`, versión 0.9.0.
- Línea base de pruebas verificada esta sesión: 145 pruebas internas OK, 52/52 pasos de navegador OK, 2/2 escenarios de acceso local OK (Chromium en la nube; Edge no verificado esta sesión, ver `REPORTE-SESION-2026-09-10.md`).
- Bloque activo del relevo (`CLAUDE-HANDOFF-IMPLEMENTACION-2026-09-09.md`, sección 8): **A cerrado** (ficha de foco completo en escritorio). Pendientes: B (Configuración general), C (laboratorio), D (jerarquía de la ficha), E (Procedimientos), F (Modo visita), G (estilo visual), y exportar/importar de un episodio.
- Siguiente paso recomendado: bloque D o B, según lo que decidas.

## 5. Límites que no cambian

Sigue rigiendo todo lo que ya dicen `CLAUDE.md` y el relevo: solo pacientes ficticios, sin diagnóstico/prescripción/firma, sin exponer `.env` ni credenciales, sin tocar la base activa fuera de pruebas, sin convertir esto en ficha clínica oficial.

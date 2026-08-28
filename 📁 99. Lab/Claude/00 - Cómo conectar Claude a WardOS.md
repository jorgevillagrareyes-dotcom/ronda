# Cómo conectar Claude a WardOS

**Actualizado:** 27-08-2026  
**Objetivo:** permitir que Claude lea la bóveda y la aplicación vigente, y produzca prompts maestros para Codex sin crear dos editores concurrentes.

## Opción recomendada: Claude Code en modo planificación

Claude Code puede leer directamente las dos carpetas locales. La bóveda contiene `CLAUDE.md`, que se carga como memoria del proyecto y define las reglas de WardOS.

### Rutas vigentes

- Bóveda: `C:\Users\jorge\Documents\Codex\WardOS`
- Aplicación 0.9.0: `C:\Users\jorge\Documents\Codex\WardOS\application\wardos-pilot`

### Inicio simple

Usa `INICIAR_CLAUDE_WARDOS.cmd` desde la raíz de la bóveda. Como la aplicación ya vive dentro de la bóveda, el iniciador abre Claude en modo de planificación sobre una única fuente de verdad.

En modo planificación, Claude inspecciona archivos y genera prompts, pero no compite con Codex modificando el proyecto.

### Flujo de trabajo

1. Abrir Claude con el iniciador.
2. Pedir: “Audita el estado real y genera el prompt maestro para la siguiente sesión de Codex”.
3. Copiar el prompt completo y pegarlo en la tarea de Codex de WardOS.
4. Dejar que Codex implemente, pruebe y actualice la bóveda.
5. Volver a Claude. Como lee las mismas carpetas, puede auditar el resultado actualizado sin que sea necesario copiar un resumen manual.

## Alternativa: Proyecto de Claude.ai

Esta alternativa sirve si no se desea instalar Claude Code, pero no ofrece acceso automático a cambios locales.

1. Crear un Project llamado `WardOS` en Claude.ai.
2. Copiar el contenido de `01 - Instrucciones para Claude Project.md` en **Project instructions**.
3. Subir inicialmente:
   - `🏥 WardOS.md.md`;
   - `WardOS Constitution.md.md`;
   - `Fase 1 - Fundamentos del producto.md.md`;
   - los cinco ADR;
   - `Backlog del MVP de gestión.md.md`;
   - `WardOS - Handoff diseño adaptativo v1.md.md`;
   - `README.md` y `docs/ARCHITECTURE.md` de la aplicación 0.9.0;
   - la ficha o módulo clínico relacionado con cada sesión.
4. Actualizar los documentos del Project después de cada bloque importante de Codex.

Claude Projects conserva conocimiento entre chats solo cuando el contenido está en la base de conocimiento del proyecto. Subir un archivo a un chat aislado no sustituye esta configuración.

## Copias que no deben usarse

- `WardOS_Project_Backup_2026-08-09/application/wardos-pilot` — versión 0.1.0.
- `wv-verify/application/wardos-pilot` — copia 0.1.0.

La aplicación vigente identificada es la versión 0.9.0 dentro de `application/wardos-pilot`; el conteo de archivos puede crecer con nuevas migraciones y pruebas y no debe usarse como criterio de vigencia.

## Límite de seguridad

No se deben entregar a Claude datos reales o identificables de pacientes. El acceso local debe limitarse a esta bóveda, la aplicación vigente y casos totalmente ficticios.

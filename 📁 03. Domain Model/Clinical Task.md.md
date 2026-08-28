# Clinical Task

**Versión:** 1.1 · **Estado:** Decisiones confirmadas del núcleo de gestión

## Definición

Una `Clinical Task` representa trabajo verificable relacionado con un paciente hospitalizado. No equivale a una frase del plan: expresa qué debe ocurrir y permite seguirlo hasta una resolución explícita. Puede vincularse al plan humano, pero nunca se crea ni se completa automáticamente a partir de él.

## Campos obligatorios y opcionales

- `id` inmutable;
- paciente y episodio;
- título accionable;
- creador y fecha/hora;
- prioridad;
- estado;
- procedencia: plan médico, resultado, interconsulta en papel, sugerencia aceptada u otra;
- versión y registro de cambios.

Son opcionales: descripción/contexto, problema y plan relacionados, responsable único, fecha/hora límite y nota de cierre libre. Una tarea sin responsable se muestra exactamente como `Sin asignación`; no se completa con un usuario ficticio ni con “equipo”.

## Estados

1. `Borrador`: aún no forma parte del plan confirmado.
2. `Pendiente`: accionable y sin iniciar.
3. `En curso`: alguien trabaja activamente.
4. `En espera`: depende de un resultado, tercero, tiempo o condición.
5. `Completado`: cierre explícito registrado por un usuario, con autor y fecha/hora; puede incluir una nota libre opcional.
6. `Cancelado`: dejó de ser necesario, con motivo.
7. `No realizado`: venció o no pudo ejecutarse, con motivo y escalamiento.

`Completado` representa lo que el usuario decidió cerrar; WardOS no lo equipara automáticamente a “resultado revisado” ni a “decisión incorporada”. La semántica clínica específica puede explicarse en el título, contexto o nota libre. Ejemplos orientadores, no tipologías estructuradas:

- examen: tomado **y** resultado revisado cuando la decisión dependa de él;
- interconsulta: solicitud en papel entregada, seguida hasta respuesta y respuesta revisada;
- medicamento: orden/administración verificada según alcance de WardOS;
- alta: documento, medicamentos, educación, controles y pendientes reconciliados.

## Prioridad

- `Crítica`: demora puede causar daño inmediato y exige una razón visible.
- `Alta`: debe resolverse dentro del turno o plazo clínico definido.
- `Normal`: necesaria hoy o durante el episodio.
- `Baja`: mejora continuidad, sin riesgo inmediato.

Prioridad no reemplaza vencimiento. Toda tarea crítica requiere una razón visible; WardOS no la infiere silenciosamente.

## Tiempo y dependencias

La estructura de la tarea conserva una fecha/hora límite opcional. No existe un campo separado de horizonte ni de “reevaluar cuando”. Las condiciones clínicas o temporales relevantes se expresan en el contexto y mediante dependencias explícitas, sin forzar una taxonomía prematura.

## Responsable único

Existe un solo campo estructurado de responsable, que identifica al usuario de WardOS que mantiene el seguimiento. No existe un segundo campo de ejecutor externo. Si Radiología, Enfermería u otro tercero participa, ese dato puede escribirse como contexto humano sin crear una falsa asignación dentro de WardOS.

## Dependencias

- bloqueada por otra tarea;
- esperando resultado;
- requiere decisión;
- requiere disponibilidad/recurso;
- depende de tercero;
- sustituye o deriva de otra tarea.

Cerrar una tarea no cambia automáticamente ninguna dependiente. Las dependencias continúan visibles para que el usuario decida si corresponde actualizarlas.

## Reapertura

Una tarea puede reabrirse si el resultado es insuficiente, cambia la condición o el cierre fue erróneo. Se conserva el cierre previo, autor, motivo y nueva versión.

## Reglas de seguridad

- No borrar tareas clínicas: cancelar o corregir con trazabilidad.
- No cambiar responsable o plazo sin registrar autor y razón.
- No completar en masa tareas críticas.
- Las tareas vencidas permanecen visibles hasta resolución explícita.
- La ausencia de actividad no equivale a incumplimiento si la tarea está legítimamente en espera.
- Una sugerencia de WardOS solo crea tarea después de aceptación humana.
- Ninguna tarea requiere un estado de supervisión o aprobación dentro de WardOS.

## Decisión sobre confirmaciones

Cerrar una tarea es reversible y ofrece deshacer inmediato; no requiere confirmación adicional, incluso si es crítica. Las confirmaciones se reservan para acciones no reversibles del episodio, como alta o cancelación. `Cancelado` y `No realizado` siempre exigen motivo.

## Preguntas abiertas

- ¿Qué plazo de inactividad debe disparar escalamiento por prioridad?

# Centro de pendientes

**Versión:** 1.1 · **Estado:** Contrato UX confirmado para el piloto

## Vistas

- críticos;
- vencidos;
- en espera;
- nuevas/borrador (`DRAFT`, definición temporal aún abierta);
- `Sin asignación`;
- completadas;
- todas.

## Tarjeta de tarea

Acción, paciente, problema, prioridad, responsable único o `Sin asignación`, fecha límite, estado, dependencias y última actividad relativa (`Actualizada hace…`). Las tareas críticas y vencidas mantienen una insignia persistente.

## Prevención de omisiones

- bandeja persistente de críticos/vencidos;
- aviso antes de cerrar turno si hay tareas huérfanas;
- resumen de cambios de responsable;
- recordatorio contextual, no notificaciones repetitivas sin nueva información;
- escalamiento solo según reglas visibles;
- agrupación de tareas duplicadas sugerida, nunca automática;
- indicador de resultado pendiente de revisión.

## Cierre reversible

La tarjeta ofrece una sola acción `Cerrar tarea`. El cierre registra autor y fecha/hora, acepta una nota libre opcional y muestra `Deshacer` de inmediato. No usa tipologías de criterio ni confirmación adicional: la reversibilidad protege frente al error. Cancelar o marcar `No realizada` conserva un circuito separado con motivo obligatorio.

## Errores que debe impedir

- completar por accidente desde una notificación;
- ocultar vencidos al cambiar de turno;
- asignar a usuario inactivo sin advertencia;
- borrar una tarea;
- cambiar fecha para quitarla de vencidos sin motivo;
- confundir “esperando tercero” con falta de seguimiento.

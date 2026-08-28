# Activity Event

**Versión:** 1.0 · **Estado:** Especificación propuesta

## Propósito

Registrar quién cambió qué, cuándo, desde dónde y por qué, sin convertir el historial en ruido.

## Eventos mínimos

- creación, edición, asignación, cambio de prioridad o plazo;
- cambio de estado, cierre, cancelación y reapertura;
- aceptación, modificación o rechazo de sugerencia;
- corrección, confirmación o reapertura por un usuario;
- lectura/acuse de cambio crítico;
- transcripción de información proveniente de papel o tercero;
- corrección de dato clínico;
- exportación o acceso sensible cuando corresponda.

## Contenido

Actor, rol, fecha/hora, entidad, valor previo/nuevo, motivo, procedencia, dispositivo/sesión y correlación con otros eventos. El registro clínico no debe permitir edición destructiva del pasado.

## Vista humana

La interfaz agrupa eventos mecánicos y destaca:

- cambio clínico relevante;
- nueva tarea crítica;
- tarea vencida o reabierta;
- cambio de responsable;
- plan validado o modificado;
- resultado que exige decisión.

El registro íntegro permanece disponible para auditoría.

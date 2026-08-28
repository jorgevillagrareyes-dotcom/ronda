# Interconsultas en papel

**Versión:** 1.0 · **Estado:** Decisión confirmada para MVP

## Principio

WardOS no envía interconsultas. Las representa como tareas pendientes porque el proceso hospitalario se realiza en papel.

## Subtareas propuestas

1. Definir motivo/pregunta clínica.
2. Completar y firmar documento en papel.
3. Entregar por el circuito correspondiente.
4. Confirmar recepción cuando sea posible.
5. Hacer seguimiento.
6. Recibir respuesta.
7. Transcribir síntesis con procedencia.
8. Revisar recomendaciones y decidir incorporación al plan.
9. Comunicar/cerrar.

## Estados específicos

- por redactar;
- papel preparado;
- entregada;
- recibida por servicio;
- pendiente de evaluación;
- respuesta disponible;
- respuesta revisada;
- cerrada;
- rechazada/no realizada.

## Seguridad

- No presentar `entregada` como `respondida`.
- Registrar especialidad, motivo, urgencia, fecha, responsable y plazo de seguimiento.
- La transcripción identifica autor del documento original y usuario que transcribe.
- Una recomendación de interconsulta no modifica automáticamente el plan.
- Si la respuesta cambia manejo urgente, crear tareas explícitas y comunicarlo según el flujo clínico del centro; WardOS no añade un estado de aprobación.

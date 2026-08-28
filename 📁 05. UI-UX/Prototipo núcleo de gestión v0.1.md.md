# Prototipo núcleo de gestión v0.1

**Versión:** 0.1  
**Estado:** Reemplazado por [[Prototipo núcleo de gestión v0.2]]  
**Datos:** exclusivamente ficticios; no utilizar con pacientes reales

## Propósito

Validar si el núcleo de gestión permite que un médico o interno responda rápidamente:

1. qué paciente requiere atención primero y por qué;
2. qué está pendiente, quién debe seguirlo y cuándo;
3. qué cambió desde la última revisión;
4. qué debe presentarse en la visita;
5. qué trabajo requiere supervisión del médico responsable.

El prototipo no es un sistema clínico funcional ni está autorizado para uso asistencial.

## Decisiones confirmadas representadas

- El censo es la entrada principal y prioriza por reglas visibles, no por una puntuación opaca.
- El plan escrito por el médico o interno es la fuente principal.
- Las propuestas de WardOS aparecen separadas, colapsadas y rotuladas como complemento que requiere aprobación clínica.
- Las tareas conservan acción, paciente, responsable de seguimiento, plazo, estado y criterio de cierre.
- Los estados considerados son borrador, pendiente, en curso, en espera, lista para revisión, completada, cancelada y no realizada.
- Los resultados nuevos no se consideran revisados automáticamente.
- Las interconsultas en papel se representan como tareas de seguimiento.
- La supervisión es individual; no existe acción de “aprobar todo”.
- El modo visita conserva cinco bloques: identidad/tiempo, contexto clínico, ingreso/trayectoria, estado y resultados de hoy, y plan/pendientes.
- Todos los nombres y datos mostrados son sintéticos.

## Propuestas de diseño a validar

- Usar el censo como pantalla inicial.
- Mostrar simultáneamente una lista priorizada y un resumen operativo del paciente seleccionado.
- Mantener cuatro espacios principales: Censo, Pendientes, Visita y Supervisión.
- Permitir crear una tarea desde el censo, el centro de pendientes o el modo visita.
- Explicar en lenguaje clínico por qué un paciente aparece primero.
- Mostrar el plan humano antes de cualquier propuesta de WardOS.
- Conservar un registro breve de cambios recientes y transferencias de responsabilidad.

## Escenarios de prueba

1. Detectar en menos de un minuto un resultado nuevo asociado a una tarea crítica vencida.
2. Abrir el paciente priorizado y preparar su presentación para la visita.
3. Crear un pendiente con responsable y criterio de cierre.
4. Cambiar una tarea a “en espera” sin perder la obligación de seguimiento.
5. Revisar un plan preparado por un interno cuando existen datos nuevos.
6. Identificar una posible alta bloqueada por coordinación externa.
7. Verificar que una interconsulta en papel siga visible hasta que su respuesta sea revisada.

## Preguntas abiertas

- ¿Debe el censo mostrar nombres completos en uso real o una representación minimizada según el contexto de pantalla?
- ¿Qué roles pueden reasignar responsables y cuáles requieren aceptación explícita del nuevo responsable?
- ¿Qué tareas deben exigir siempre revisión del tratante antes del cierre?
- ¿Cuánto tiempo debe persistir el indicador de “resultado nuevo” y qué acción constituye una revisión válida?
- ¿La supervisión debe organizarse primero por paciente, por autor o por urgencia?
- ¿Qué información mínima necesita el traspaso de turno para ser clínicamente suficiente sin sobrecargar?
- ¿Cuáles son las reglas configurables por hospital y cuáles deben ser invariantes de WardOS?

## Criterio para pasar a la siguiente iteración

Realizar pruebas con casos sintéticos y comprobar que los usuarios pueden completar los siete escenarios sin confundir:

- tarea pendiente con plan clínico;
- “en espera” con tarea abandonada;
- propuesta WardOS con indicación médica;
- resultado disponible con resultado revisado;
- preparación del interno con aprobación del supervisor.

## Relación con otras notas

- [[Censo y priorización de sala]]
- [[Centro de pendientes]]
- [[Modo visita]]
- [[Bandeja de supervisión]]
- [[Ciclo diario de gestión]]
- [[Criterios de aceptación - Núcleo de gestión]]

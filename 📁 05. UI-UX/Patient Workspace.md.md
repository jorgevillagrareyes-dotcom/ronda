# Patient Workspace

Version: 0.2

Status: Draft de fase posterior

> [!warning] Alcance
> La estructura y sus métricas son propuestas; requieren validación de flujo y no constituyen alcance aprobado del MVP.

---

# Objetivo

El Patient Workspace constituye el centro de trabajo del médico durante la hospitalización.

Su propósito no es mostrar toda la información del paciente.

Su propósito es permitir comprender completamente el estado actual del paciente en menos de 30 segundos.

El contenido longitudinal se define en [[Resumen longitudinal del paciente]].

Toda decisión de diseño deberá contribuir a disminuir la carga cognitiva del usuario.

La gestión del trabajo abierto es la función principal. Las sugerencias clínicas son un complemento colapsable y nunca deben desplazar pendientes, responsables, plazos o cambios.

---

# Filosofía

El Workspace debe responder, en orden, las preguntas que naturalmente se hace un médico al comenzar la evaluación de un paciente.

1. ¿Quién es este paciente?
2. ¿Por qué está hospitalizado?
3. ¿Cómo ha evolucionado?
4. ¿Cómo está hoy?
5. ¿Qué debo hacer hoy?

Si el usuario necesita abandonar el Workspace para responder estas preguntas, el diseño debe reconsiderarse.

---

# Estructura General

El Workspace estará dividido en nueve bloques principales.

1. Header
2. Historia Clínica
3. Problemas Activos
4. Resumen del Día
5. Examen Físico
6. Laboratorios
7. Plan
8. Pendientes
9. Timeline

Estos bloques se organizan en vistas complementarias. El **Resumen** longitudinal y la **Evolución de hoy** deben coexistir: abrir o registrar una evolución nunca reemplaza ni oculta el resumen del paciente.

El Workspace incorpora además una vista de **Visita**, con presentación breve y completa, y un bloque perioperatorio opcional por paciente.

Cada bloque posee una función específica y un nivel distinto de prioridad visual.

---

# Jerarquía visual

El Workspace debe utilizar tres niveles de prioridad.

## Prioridad primaria

Información necesaria para decidir qué requiere atención inmediata.

- Identificación y ubicación del paciente.
- Motivo de hospitalización.
- Problemas activos y su estado.
- Cambios clínicos desde el encuentro anterior.
- Alertas de seguridad.
- Pendientes críticos.

## Prioridad secundaria

Información necesaria para completar la evaluación diaria.

- Examen físico.
- Laboratorios prioritarios y tendencias.
- Plan organizado por problema.
- Tratamientos y dispositivos relevantes.

## Prioridad terciaria

Contexto disponible bajo demanda, sin competir con la información actual.

- Historia completa.
- Resultados antiguos.
- Evoluciones previas.
- Eventos históricos del Timeline.

---

# Especificación de los bloques

## 1. Header

Debe permanecer visible durante el desplazamiento y mostrar:

- Nombre e identificador del paciente.
- Edad y sexo.
- Servicio, habitación y cama.
- Fecha y días de hospitalización.
- Alergias.
- Alertas clínicas relevantes.

Las alergias y alertas nunca deben depender únicamente del color para ser reconocibles.

## 2. Historia Clínica

Debe resumir el contexto estable del ingreso:

- Motivo de ingreso.
- Historia clínica resumida.
- Morbilidades relevantes.
- Estado funcional basal.
- Hitos principales de la hospitalización.

El bloque se muestra resumido por defecto y puede expandirse sin abandonar el Workspace.

## 3. Problemas Activos

Es el eje principal de organización clínica. Cada problema debe mostrar:

- Nombre y prioridad.
- Estado actual: mejor, igual o peor, siempre definido por el clínico.
- Cambio más reciente.
- Objetivo actual.
- Plan relacionado.
- Alertas y pendientes asociados.

Los problemas resueltos permanecen accesibles, pero no compiten visualmente con los activos.

## 4. Resumen del Día

Debe reunir exclusivamente novedades desde el último Clinical Encounter:

- Eventos intercurrentes.
- Cambios de síntomas.
- Cambios en soporte o tratamiento.
- Nuevos resultados relevantes.
- Evaluaciones de otros equipos.

WardOS puede ordenar y resumir datos registrados, pero el usuario valida cualquier texto clínico antes de incorporarlo a una evolución.

## 5. Examen Físico

Debe permitir registrar hallazgos actuales y cambios respecto al día previo. Su especificación detallada se encuentra en [[Physical Examination]].

## 6. Laboratorios

Presenta primero los exámenes vinculados con problemas activos y luego el resto por categorías. Cada [[Laboratory Result]] conserva valor, unidad, rango de referencia, procedencia y tendencia. Su especificación visual detallada se encuentra en [[Laboratory Panel]].

## 7. Plan

El plan se organiza por problema clínico y, cuando corresponda, por tipo de acción:

- Medicamentos.
- Exámenes.
- Procedimientos.
- Interconsultas.
- Nutrición y rehabilitación.
- Criterios o preparación de alta.

Cada acción debe indicar responsable, estado y fecha objetivo cuando estos datos sean relevantes.

Cada problema activo reúne estado, objetivo, evolución, análisis, plan, resultados y pendientes relacionados. Esta es la organización principal del análisis y plan.

## 8. Pendientes

Debe separar claramente:

- Críticos o con riesgo de omisión.
- Para hoy.
- En espera de un resultado o tercero.
- Completados recientemente.

Cada pendiente puede vincularse con uno o más problemas y debe registrar responsable, vencimiento y estado.

## 9. Timeline

Entrega una secuencia cronológica unificada de eventos relevantes:

- Ingreso y traslados.
- Aparición o resolución de problemas.
- Procedimientos.
- Inicio, modificación o suspensión de tratamientos importantes.
- Resultados críticos.
- Interconsultas y decisiones relevantes.

Debe permitir filtrar por tipo de evento y por problema clínico.

---

# Flujo de uso diario

1. El usuario abre al paciente y revisa alertas, problemas y cambios.
2. Consulta laboratorios y eventos relevantes antes de la evaluación presencial.
3. Registra síntomas y examen físico junto al paciente.
4. Actualiza el estado de cada problema.
5. Define el plan y asigna pendientes.
6. Revisa los datos estructurados y genera un [[Borrador de evolución asistida]].
7. Edita el texto SOAP completo y registra el Clinical Encounter interno.
8. Copia el texto revisado como base para la evolución en el sistema hospitalario oficial.

---

# Reglas de interacción

- Un paciente nuevo comienza con una ficha clínica vacía y abre primero la vista **Ingreso**.
- Ningún módulo puede mostrar datos pertenecientes a otro paciente. El aislamiento se aplica a ingreso, evolución, problemas, laboratorio, imágenes, tratamientos, dispositivos y pendientes.
- Los textos de ayuda y ejemplos deben ser `placeholder`, nunca valores precargados que puedan guardarse como si fueran clínicos.
- Los datos ausentes se muestran como **Sin registrar** y permanecen visibles en una lista de faltantes.
- La información crítica debe estar disponible sin más de un clic.
- El usuario no debe escribir dos veces el mismo dato.
- Todo texto generado debe distinguirse del contenido validado por el profesional.
- Cada sección generada debe derivar de datos ingresados o confirmados por el médico.
- El usuario debe poder editar el borrador completo antes de registrarlo o copiarlo.
- Guardado automático no equivale a validación clínica.
- Los cambios deben conservar autor, fecha y procedencia.
- No debe utilizarse únicamente color para comunicar estado o riesgo.
- La interfaz debe funcionar con teclado y en pantallas hospitalarias de resolución limitada.

---

# Criterios de aceptación iniciales

- Al crear un paciente, historia, examen, laboratorio, problemas, tratamientos y evolución aparecen vacíos.
- Completar parcialmente el ingreso no produce datos clínicos inferidos y el resumen identifica lo que falta.
- Un usuario puede identificar paciente, motivo de ingreso, problemas activos, alertas y tareas del día en menos de 30 segundos.
- Puede revisar el cambio de un laboratorio prioritario sin abandonar el Workspace.
- Puede registrar un cambio del examen físico sin copiar el examen previo completo.
- Puede asociar una acción o pendiente a un problema clínico.
- Puede reconocer qué información fue generada, editada y validada.
- Puede recuperar el contexto histórico sin perder el estado actual del encuentro.

## Componentes relacionados

- [[Censo y priorización de sala]]
- [[Centro de pendientes]]
- [[Modo visita]]
- [[Ingreso manual y evolución diaria]]
- [[Criterios de aceptación - Núcleo de gestión]]

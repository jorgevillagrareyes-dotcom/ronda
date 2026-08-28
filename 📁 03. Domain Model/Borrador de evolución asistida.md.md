# Borrador de evolución asistida

**Versión:** 1.1 · **Estado:** I4 implementado en piloto ficticio; pendiente validación clínica visual

## Definición

Un `ProgressNoteDraft` es un texto clínico editable construido desde los datos que el médico ingresa o confirma durante un [[Clinical Encounter]]. Su objetivo es disminuir trabajo repetitivo y producir una base completa para la evolución en el sistema hospitalario.

No es una evolución autónoma, una firma ni el registro clínico oficial.

## Autoría

- El médico que realiza el encuentro es el autor.
- WardOS figura como mecanismo de composición, no como autor clínico.
- Registrar el borrador conserva autor, fecha, hora y versión.
- Copiar el texto no modifica automáticamente la ficha hospitalaria.

## Entradas permitidas

- identificación y día de hospitalización;
- causa de ingreso y problemas activos;
- relato subjetivo confirmado;
- signos vitales y soportes;
- balance, diuresis y otros controles;
- examen físico actual confirmado;
- heridas, drenajes y dispositivos;
- laboratorio e imágenes revisados;
- evaluación clínica escrita por el médico;
- objetivos, plan humano y pendientes.

## Formato inicial

### Subjetivo

Síntomas, percepción del paciente, eventos desde la última evaluación, tolerancia, dolor y función relevante.

### Objetivo

Estado general explícitamente seleccionado, signos vitales, soportes, balance, examen físico, dispositivos, laboratorio e imágenes.

### Análisis

Integración redactada o corregida por el médico y organizada principalmente por problemas.

### Plan

Conductas, objetivos y pendientes redactados por el médico y organizados por problema. Cada problema puede conservar estado, objetivo, análisis, plan y tareas relacionadas.

## Reglas de composición

- No escribir “buen estado general”, “afebril”, “estable” o equivalentes si el usuario no los ingresó o confirmó.
- No convertir el examen previo en hallazgo actual.
- No interpretar automáticamente una tendencia como mejoría clínica.
- Omitir datos ausentes o mostrarlos como pendientes antes de generar.
- Mantener unidades y fechas.
- Permitir que el usuario vea de qué dato proviene cada sección.
- Regenerar no debe borrar ediciones manuales sin advertencia.
- El texto final siempre es editable.

## Estados

1. `En preparación`: datos estructurados incompletos.
2. `Borrador generado`: texto compuesto, aún no revisado.
3. `Editado por médico`: contiene cambios manuales.
4. `Registrado internamente`: versión conservada en WardOS.
5. `Copiado`: el usuario activó la acción de copia; no confirma ingreso al sistema hospitalario.
6. `Corregido`: nueva versión posterior.

## Implementación confirmada I4 — 2026-08-10

- Entidad `evolution_drafts` aislada por equipo, con versión optimista, revisiones y auditoría transaccional.
- Fuentes permitidas: subjetivo, signos vitales y examen del encuentro confirmado elegido; laboratorios revisados o incorporados; problemas humanos activos/en evaluación; plan humano escrito.
- Toda frase generada conserva `sourceRefs` con tipo, identificador y versión, además de una instantánea de las fuentes.
- Los datos ausentes producen advertencias por sección. El examen físico previo no se incorpora.
- Formatos `BRIEF`, `VISIT` y `COMPLETE` derivan de las mismas fuentes confirmadas.
- El profesional puede editar y guardar el borrador. Los estados no borran versiones anteriores.
- `Copiado` registra autor, fecha y hash, con `official_registration = false`; no declara registro en la ficha institucional.
- Las propuestas de WardOS permanecen fuera del SOAP y desactivadas hasta I7.

## Propuestas pendientes de validación

- Ajustar densidad, lenguaje y cantidad de frases por formato mediante piloto simulado con residentes de cirugía.
- Decidir si el rótulo `Registrado internamente` se mantiene o se reemplaza por uno aún menos confundible con la ficha oficial.

## Preguntas abiertas

- ¿SOAP será la única plantilla inicial o existirán variantes por servicio?
- ¿Qué campos mínimos bloquean la generación y cuáles solo producen una advertencia?
- ¿Cómo se protege una edición manual cuando se actualizan laboratorios?
- ¿Se copiará texto plano, texto con encabezados o ambas versiones?
- ¿Qué abreviaturas institucionales deben evitarse o configurarse?

## Actualización confirmada 2026-08-12 — protección de la edición clínica

### Decisiones confirmadas

- Las cuatro secciones editables del SOAP (`Subjetivo`, `Objetivo`, `Análisis` y `Plan`) mantienen un búfer recuperable mientras exista texto sin guardar.
- El guardado comprueba cada sección contra el texto enviado. WardOS solo reemplaza la vista cuando las cuatro coinciden exactamente.
- Si el guardado falla, la respuesta difiere o la página se recarga antes de confirmar, se conserva y recupera el texto escrito por el profesional.
- Copiar o registrar internamente queda bloqueado mientras existan cambios pendientes de guardar.
- Guardar una revisión o una corrección elimina el búfer únicamente después de una confirmación válida del servidor.
- La trazabilidad de fuentes permanece disponible en un único bloque desplegable y no compite visualmente con el texto clínico.

### Propuesta pendiente de validación humana

- Repetir en Edge una microprueba con texto distintivo en las cuatro secciones, recarga deliberada y guardado final antes de reanudar la ronda simulada.

### Preguntas abiertas

- Definir si una evolución retrospectiva podrá elegir fecha y hora o si esta capacidad quedará fuera del piloto individual.
- Definir con los usuarios el significado exacto de la abreviatura `PAI`; hasta entonces WardOS utiliza el rótulo no ambiguo **Inflamación**.

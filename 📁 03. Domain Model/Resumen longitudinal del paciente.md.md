# Resumen longitudinal del paciente

**Versión:** 1.0 · **Estado:** Especificación propuesta del núcleo de gestión

## Propósito

El resumen longitudinal permite comprender al paciente hospitalizado sin reconstruir manualmente toda la historia cada mañana. No reemplaza la evolución diaria: presenta el contexto estable, los hitos acumulados y la situación actual.

## Cinco bloques confirmados

1. **Identidad y tiempo:** edad, cama, días hospitalizado, día postoperatorio y días de antibiótico.
2. **Contexto clínico:** patologías de base y causa de hospitalización.
3. **Historia y trayectoria:** anamnesis de ingreso e hitos breves día a día.
4. **Resultados:** laboratorio, imágenes y tendencias previas y actuales.
5. **Acción:** problemas, objetivos, cumplimiento, pendientes y próximos pasos.

## Composición híbrida

El resumen combina:

- datos estructurados derivados del episodio;
- hitos seleccionados desde encuentros, procedimientos y tratamientos;
- texto longitudinal editado por el médico;
- situación actual tomada del último encuentro registrado.

WardOS puede organizar y proponer una síntesis, pero los hitos clínicos y la interpretación siguen siendo editables por el médico.

## Actualización

- El ingreso crea la primera versión.
- Cada evolución puede proponer nuevos hitos.
- Registrar una evolución no reemplaza el resumen completo.
- El usuario decide si un evento diario merece incorporarse a la trayectoria longitudinal.
- Las correcciones conservan versiones previas.

## Criterios de aceptación

- Responder los cinco bloques en menos de 30 segundos.
- Distinguir información estable, trayectoria y situación de hoy.
- Abrir la fuente de cada dato relevante.
- Pasar del resumen a la evolución, laboratorio, imagen o pendiente en una acción.
- No presentar una interpretación generada como confirmada por el médico.

## Preguntas abiertas

- ¿Qué eventos se incorporan automáticamente como hechos y cuáles requieren selección?
- ¿Quién mantiene el texto longitudinal cuando varios médicos usan WardOS?
- ¿Cuánto detalle diario debe conservarse visible antes de colapsar la trayectoria?
- ¿Qué elementos deben acompañar siempre un traspaso o traslado?


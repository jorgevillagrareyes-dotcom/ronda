# Preparación y visita clínica

**Versión:** 0.2  
**Estado:** Descubrimiento  
**Última actualización:** 09-08-2026

## Propósito

Describir qué necesita comprender el médico durante la preparación y realización de la visita hospitalaria. Esta nota registra necesidades clínicas confirmadas sin fijar todavía una interfaz ni un orden rígido de trabajo.

## Necesidades confirmadas

Durante la visita, el usuario necesita poder responder:

1. **¿Quién es el paciente?**
2. **¿Cómo ha evolucionado durante la hospitalización?**
3. **¿Cómo ha estado hoy?**
4. **¿Qué pendientes existen?**
5. **¿Qué viene a continuación?**
6. **¿Qué información clínica respalda la evaluación actual?**

La información de respaldo incluye, al menos, historia clínica y laboratorios. También existe la necesidad general de acceder a los demás datos relevantes del paciente.

### Contenido clínico requerido durante la visita

Se confirmó la necesidad de consultar:

- Nombre y edad.
- Días de hospitalización.
- Días de tratamiento antibiótico.
- Patologías de base.
- Causa o problema que motivó la hospitalización.
- Anamnesis de ingreso exhaustiva.
- Condición al ingreso, incluidos laboratorio y estado hemodinámico.
- Manejo realizado para la patología durante la hospitalización.
- Tratamientos recibidos y su secuencia temporal.
- Evolución desde el ingreso y resumen breve de cada día.
- Estado clínico actual.
- Examen físico actual detallado y adaptado a la patología.
- Laboratorios actuales y previos.
- Imágenes actuales y previas.
- Tendencia de resultados: aumento, estabilidad o disminución.
- Objetivos del tratamiento.
- Progreso en el cumplimiento de cada objetivo.
- Pendientes.
- Necesidad de interconsulta.
- Próximos pasos para el paciente.

La repetición de laboratorios y pendientes en la descripción del flujo refuerza que ambos son elementos centrales de la visita, no contenido secundario.

### Cinco grupos prioritarios al abrir al paciente

1. **Identificación y tiempo:** nombre, edad, días hospitalizado y días de antibióticos.
2. **Contexto clínico:** patologías de base y patología o problema que causa la hospitalización.
3. **Historia y trayectoria:** historia clínica de ingreso y evolución breve día a día.
4. **Resultados y tendencias:** laboratorios e imágenes previas y actuales, con su comportamiento temporal.
5. **Acción:** pendientes y orientación sobre lo que sigue para el paciente.

## Interpretación propuesta

Estas necesidades pueden organizarse en seis capas de contexto:

| Capa | Pregunta | Contenido posible |
|---|---|---|
| Identidad y contexto | ¿Quién es? | Motivo de ingreso, antecedentes y situación basal |
| Trayectoria | ¿Cómo ha evolucionado? | Hitos, problemas y cambios desde el ingreso |
| Estado actual | ¿Cómo ha estado hoy? | Eventos recientes, síntomas, signos vitales, examen y soporte actual |
| Trabajo abierto | ¿Qué falta? | Pendientes, resultados esperados y acciones no completadas |
| Próximo paso | ¿Qué sigue? | Plan inmediato, reevaluaciones, decisiones y preparación de alta |
| Evidencia | ¿En qué se sustenta? | Laboratorios, imágenes, tratamientos, interconsultas y documentación clínica |

Esta tabla es una **propuesta de organización**, no una taxonomía clínica confirmada.

### Presentación longitudinal propuesta

- Conservar una referencia clara del estado de ingreso.
- Presentar una evolución resumida por día, sin obligar a leer evoluciones completas.
- Mostrar valores actuales junto con tendencias y permitir abrir el detalle histórico.
- Usar curvas cuando faciliten interpretar una serie temporal, conservando siempre los valores numéricos, unidades, fechas y rangos de referencia.
- Organizar objetivos, acciones y resultados de modo que pueda verse si cada objetivo avanza, permanece sin cambios o requiere reevaluación.

Estas son **propuestas de presentación**. Aún deben validarse contra tiempo disponible, calidad de datos y diferencias entre servicios.

## Ambigüedades que no deben cerrarse todavía

### “Conocer al paciente”

Se confirmó que incluye identificación, patologías de base, causa de hospitalización, anamnesis de ingreso y trayectoria hospitalaria. Falta definir cuánto detalle debe estar visible de inmediato y cuánto debe quedar expandible.

### “Cómo ha evolucionado”

Se necesitan una referencia del ingreso y una evolución breve día a día. Sigue abierto si además debe existir una comparación destacada con el día anterior, la última evaluación o los objetivos terapéuticos.

### “Cómo ha estado hoy”

Debe definirse qué intervalo representa “hoy” en trabajo por turnos: día calendario, últimas 24 horas o tiempo desde la última evaluación.

### “Qué es lo próximo”

Puede incluir la siguiente acción, la próxima reevaluación, un resultado esperado, una interconsulta, una decisión condicionada, una meta clínica o el siguiente paso hacia el alta.

### “Sugerencias”

Se confirmó que WardOS debe ofrecer ambas capas:

- mostrar el plan y los próximos pasos escritos por el médico, interno u otro integrante autorizado;
- proponer manejo clínico basado en guías vigentes.

Estas capas deben permanecer diferenciadas. WardOS no debe presentar una recomendación generada como decisión del equipo. El alcance, evidencia, validación profesional y seguridad de las propuestas se desarrolla en [[Propuestas de manejo clínico]].

### Análisis de tendencias

“Aumentó”, “se mantuvo” o “disminuyó” puede ser una descripción matemática o una interpretación clínica. El cálculo numérico puede automatizarse; decidir si el cambio representa mejoría o empeoramiento depende del contexto, la dirección clínica esperada, el intervalo y la relevancia del cambio.

### Examen físico acorde a la patología

Está confirmado que debe ser detallado y pertinente. Falta decidir quién define las secciones prioritarias, cómo se manejan múltiples patologías y qué elementos mínimos nunca deben omitirse.

### “Todos los datos del paciente”

No implica necesariamente mostrar todo simultáneamente. Debe distinguirse entre información que debe verse de inmediato, información accesible bajo demanda y datos que no aportan a la visita actual.

## Preguntas abiertas para la siguiente validación

- Dentro de cada uno de los cinco grupos confirmados, ¿qué debe estar visible de inmediato y qué puede desplegarse?
- Además del ingreso y la secuencia diaria, ¿debe destacarse la comparación con el día anterior, con una meta o con ambos?
- ¿Qué período debe cubrir “cómo ha estado hoy”?
- ¿Qué categorías de manejo podrá proponer WardOS y en qué patologías comenzará?
- ¿Cómo se define y documenta un objetivo terapéutico, y quién determina si se está cumpliendo?
- ¿Qué criterios determinan la necesidad de una interconsulta?
- ¿Qué significa “detallado” para el examen físico y qué componentes varían según la patología?
- ¿Qué datos revisas siempre y cuáles solo según el problema clínico?
- ¿La preparación ocurre paciente por paciente o primero se prioriza toda la lista?

## Relación con otras notas

- [[Fase 1 - Fundamentos del producto]] mantiene las decisiones y preguntas generales.
- [[Patient Workspace]] contiene una propuesta de interfaz que debe validarse contra este flujo.
- [[Clinical Encounter]] propone una unidad de trabajo diaria, todavía no confirmada.

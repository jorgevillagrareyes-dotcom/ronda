# Arquitectura lógica del MVP de gestión

**Versión:** 1.0 · **Estado:** Propuesta tecnológica independiente de stack

La especificación detallada de entidades, estados e invariantes se mantiene en [[Modelo de datos y estados del MVP]]. La secuencia de construcción y sus puertas de calidad se mantienen en [[Plan de implementación técnica del MVP]].

## Principio

Separar gestión clínica, contenido basado en evidencia y generación asistida. El gestor debe seguir funcionando si el motor de recomendaciones está deshabilitado.

## Componentes

### Identidad y acceso

Usuarios, roles, sesiones, centro, servicio, equipo y permisos. Acceso inicial solo para internos, médicos generales y especialistas.

### Censo y episodios

Ingreso y edición manual de pacientes, ubicación, episodio, altas/traslados, pertenencia a equipo y prioridad personal de ronda. La fuente hospitalaria oficial permanece externa.

### Problemas y objetivos

Problemas activos/resueltos, estado clínico validado, objetivos diarios y evaluación temporal.

### Motor de trabajo

Tareas, dependencias, prioridad, responsables, plazos, recurrencia, cierre, reapertura, escalamiento y traspaso.

### Plan y encuentro

Plan humano versionado, encuentro diario, síntomas, signos vitales, examen físico, laboratorio manual, curvas, resumen de visita y evolución. Guardar borrador no equivale a registrar la evolución.

### Captura clínica diaria

Entradas estructuradas con autoría y procedencia. Los hallazgos previos pueden mostrarse como referencia, pero no se copian como observados sin acción explícita del usuario.

### Compositor de evolución

Construye un borrador SOAP o una plantilla equivalente a partir de datos estructurados confirmados. Conserva trazabilidad frase-dato, declara ausencias y nunca completa hallazgos por inferencia. El texto permanece editable y no se convierte en registro hospitalario oficial.

### Actividad y auditoría

Eventos inmutables y vista humana agrupada. La reconstrucción histórica debe ser posible.

### Contenido clínico

Biblioteca versionada, reglas, fuentes, población y fecha de expiración. No escribe en el plan.

### Sugerencias

Evalúa datos disponibles, declara ausencias y genera una propuesta separada. No ejecuta conductas ni usa estados de aprobación; solo una acción explícita del usuario puede copiar contenido o crear una tarea.

## Entidades mínimas

`User`, `Role`, `CareTeam`, `Patient`, `HospitalEpisode`, `ClinicalProblem`, `DailyObjective`, `ClinicalEncounter`, `VitalSignSet`, `PhysicalExamination`, `LaboratoryResult`, `ProgressNoteDraft`, `HumanPlan`, `ClinicalTask`, `TaskDependency`, `Handoff`, `ConsultationTask`, `ActivityEvent`, `EvidenceRecommendation`, `Suggestion`, `Acknowledgement`.

## Consistencia

- Identificadores inmutables.
- Control de versión optimista para evitar sobrescritura silenciosa.
- Fechas almacenadas con zona horaria y mostradas en hora local.
- Eliminación lógica para entidades clínicas.
- Toda transición de estado validada en servidor.
- Idempotencia para acciones repetidas por mala conectividad.

## Disponibilidad y contingencia

- Definir si el MVP requiere conexión permanente o modo degradado.
- Mostrar última sincronización.
- Exportación imprimible de censo y pendientes para contingencia.
- Restauración probada, no solo copias de respaldo.
- Fuente oficial hospitalaria claramente visible para evitar falsa dependencia.

## Separación de seguridad

- Permisos por centro/equipo/episodio.
- Cifrado en tránsito y reposo.
- Secretos fuera del código.
- Auditoría de acceso y exportación.
- Ningún dato clínico real en desarrollo o demostración.
- Ambiente de contenido clínico separado de producción.

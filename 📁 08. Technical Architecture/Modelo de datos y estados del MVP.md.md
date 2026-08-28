# Modelo de datos y estados del MVP

**Versión:** 0.3  
**Estado:** Núcleo implementado; extensión de ingreso 0.9.0 verificada  
**Última actualización:** 11-08-2026

## Propósito

Definir el modelo mínimo que soporta [[Especificación funcional construible del MVP]] sin convertir decisiones clínicas ambiguas en reglas de software. Complementa [[Arquitectura lógica del MVP de gestión]] y enlaza los modelos de dominio detallados.

## Principios confirmados

- Cada episodio y sus módulos están aislados de los demás pacientes.
- Toda información clínica relevante conserva autoría, tiempo, procedencia y versión.
- El plan humano, los datos registrados y las sugerencias son objetos distintos.
- No existe una entidad de aprobación o supervisión clínica del trabajo cotidiano.
- El registro hospitalario oficial permanece fuera de WardOS.
- Los datos de laboratorio pueden crecer sin depender de un catálogo cerrado.
- Guardar, registrar internamente y copiar una evolución son eventos diferentes.
- Evolucionar es el acto de registrar y confirmar el encuentro actual; el SOAP es una salida automática de ese acto, no una acción clínica separada.
- Modo visita es una consulta en vivo de los agregados confirmados; no persiste una compilación ni requiere un evento “generar”.

## Propuesta para congelar: agregados y relaciones

```text
Organization
└── CareTeam
    ├── TeamMembership ── User
    └── HospitalEpisode ── Patient
        ├── ClinicalProblem
        │   ├── DailyObjective
        │   ├── HumanPlanEntry
        │   └── ClinicalTask
        ├── ClinicalEncounter
        │   ├── SubjectiveEntry
        │   ├── VitalSignSet
        │   ├── PhysicalExamination
        │   ├── AssessmentEntry
        │   ├── HumanPlanEntry
        │   └── ProgressNoteDraft
        ├── LaboratoryResult
        │   └── LaboratoryReview
        ├── ImagingRecord
        ├── TreatmentCourse
        ├── ConsultationTask
        ├── Handoff
        └── ActivityEvent
```

`ActivityEvent` referencia cualquier agregado sin convertirse en su fuente primaria. Las sugerencias y el contenido de evidencia se mantienen en un contexto separado.

## Entidades mínimas

### User

- `id`
- `display_name`
- `professional_type`
- `active`
- `created_at`, `updated_at`

No almacenar credenciales clínicas o identificadores profesionales innecesarios para el piloto simulado.

### CareTeam y TeamMembership

- `CareTeam`: `id`, organización, centro, servicio, nombre, estado.
- `TeamMembership`: usuario, equipo, conjunto de capacidades, vigencia.

El permiso se evalúa por capacidad y ámbito, no por una presunta superioridad clínica del título.

### Patient

Representa a la persona sin asumir que un episodio equivale al paciente.

- `id` interno inmutable.
- nombre visible o alias ficticio.
- fecha de nacimiento o edad documentada.
- sexo/género solo si fue registrado y es pertinente al alcance.
- marcadores explícitos de dato desconocido o ficticio.

Los identificadores hospitalarios reales permanecen fuera del piloto simulado.

### HospitalEpisode

- `id`, `patient_id`, equipo responsable.
- servicio, sala, cama o ubicación manual.
- fecha/hora de ingreso y procedencia.
- motivo de hospitalización.
- estado y fecha/hora de transición.
- prioridad personal mediante entidad separada `RoundPriority`.
- versión de concurrencia.

#### Estados propuestos

`Borrador → Activo → En traslado → Activo | Alta | Cancelado`

- `Borrador`: episodio mínimo, ingreso incompleto.
- `Activo`: visible en el censo y utilizable.
- `En traslado`: transición explícita, tareas aún visibles.
- `Alta`: solo lectura operativa, con trabajo reconciliado.
- `Cancelado`: creación errónea conservada para auditoría.

No se permite borrar físicamente un episodio clínico.

### RoundPriority

- episodio, usuario, categoría, motivo, posición opcional, fecha de vigencia.

#### Categorías propuestas

`Crítica`, `Alta`, `Habitual`, `Baja`, `Sin priorizar`.

La prioridad es personal. Una alerta o tarea crítica del equipo es un dato diferente y puede informar, pero no sobrescribir, la decisión del usuario.

### ClinicalProblem

Usar el modelo de [[Clinical Problem]]. Campos mínimos:

- episodio, título, tipo, fecha de inicio, estado.
- autor y momento de última evaluación.
- resumen clínico actual escrito por un usuario.
- vínculos a objetivos, plan, resultados y tareas.

#### Estados propuestos

`Activo`, `En evaluación`, `Resuelto`, `Inactivo/error`.

La evolución `mejor/igual/peor` nunca se deduce solo del estado; es una evaluación humana separada.

### DailyObjective

- episodio, problema, formulación, criterios observables y estado.
- autor, última evaluación y motivo del cambio.

#### Estados propuestos

`Propuesto por usuario → Activo → Cumplido | No cumplido | Replanteado | Cancelado`

Se elimina el campo obligatorio `approver` de la propuesta anterior. Puede registrarse quién evaluó el objetivo, sin convertirlo en aprobación clínica.

### ClinicalEncounter

Unidad estructurada de evaluación de un usuario en un período declarado.

- episodio, tipo, intervalo observado, autor, estado.
- referencias a datos subjetivos, objetivos, examen, análisis y plan.
- versión y momento de registro interno.

#### Tipos propuestos

`Ingreso`, `Evaluación diaria`, `Evento`, `Preoperatorio`, `Postoperatorio`, `Otro`.

#### Estados propuestos

`DRAFT → CONFIRMED → CORRECTED`

`DRAFT` se guarda en servidor. `CONFIRMED` impide edición directa. `CORRECTED` representa una nueva versión con motivo y referencia a la versión corregida; nunca elimina la instantánea anterior.

No existe “aprobado”. Varias evaluaciones del mismo período pueden coexistir si conservan autoría y no se fusionan silenciosamente.

### VitalSignSet y PhysicalExamination

Cada registro incluye:

- episodio, encuentro, instante o intervalo observado.
- autor, procedencia y estado de confirmación.
- elementos estructurados y texto complementario.
- `No evaluado`, `No aplica`, `Desconocido` por elemento cuando corresponda.

El examen previo puede referenciarse, pero la evaluación actual siempre se crea vacía.

### LaboratoryResult

Usar el modelo universal de [[Laboratory Result]]. Campos mínimos:

- episodio, analito o nombre original, tipo de valor, valor y unidad.
- fecha de muestra, fecha de resultado y fecha de registro.
- intervalo o bandera de referencia solo si la fuente lo aporta.
- método de captura, texto fuente y usuario que confirma.
- estado de confirmación y versión.

#### Estados implementados

El resultado confirmado por el usuario nace `AVAILABLE`, avanza manualmente a `REVIEWED` y luego a `INCORPORATED`. Una corrección aumenta la versión sin cambiar silenciosamente el estado operativo.

Los borradores de panel y texto son entidades separadas en `DRAFT`; confirmarlos crea resultados individuales. Guardarlos nunca crea resultados.

### LaboratoryReview

Objeto separado del resultado:

- resultado o conjunto revisado, revisor, fecha/hora.
- interpretación humana opcional.
- problema o decisión vinculada opcional.
- acción resultante opcional.

#### Estados propuestos

`AVAILABLE → REVIEWED → INCORPORATED`

`Incorporado a decisión` no significa que la decisión se ejecutó.

### ImagingRecord

Para el MVP manual:

- tipo de estudio, región, fecha, procedencia.
- enlace o referencia externa opcional sin copiar imágenes.
- informe textual confirmado y síntesis humana separada.
- estado de revisión equivalente al laboratorio.

### TreatmentCourse

Representa el tratamiento documentado, no una orden ejecutable.

- episodio, problema, nombre, categoría, inicio, término previsto/real.
- esquema textual, vía/frecuencia si fueron registradas.
- indicación humana y autor.
- estado `Planificado`, `Activo`, `Suspendido`, `Completado`, `Desconocido`.

Para antibióticos debe poder calcular días calendario desde fechas registradas, mostrando la regla usada y permitiendo corrección.

### HumanPlanEntry

- encuentro, problema, texto, autor, fecha/hora y versión.
- tipo de acción, condición y vínculos a tareas.

El plan no cambia por una sugerencia WardOS. Convertir texto en tarea requiere confirmación explícita y control de duplicados.

### ClinicalTask

Usar [[Clinical Task]] como especificación de dominio.

#### Estados confirmados como línea base de dominio

`Borrador`, `Pendiente`, `En curso`, `En espera`, `Completada`, `Cancelada`, `No realizada`.

#### Modelo simplificado confirmado

- Un único `owner_user_id` opcional; su ausencia se presenta como `Sin asignación`.
- No existe un ejecutor externo estructurado. La participación de terceros puede documentarse en el contexto humano.
- La fecha/hora límite es opcional. Se eliminan los campos estructurados de horizonte y condición de reevaluación.
- No existe tipología de criterio de cierre. `Cerrar tarea` lleva a `Completada`, registra autor y fecha/hora, y admite una `closure_note` libre opcional.
- El cierre es reversible a `Pendiente` y ofrece deshacer inmediato. `Cancelada` y `No realizada` conservan motivo obligatorio.
- Una tarea crítica no requiere confirmación adicional para cerrar porque el cambio es reversible; las confirmaciones quedan reservadas a acciones no reversibles del episodio.

### ConsultationTask

Especialización de tarea para [[Interconsultas en papel]].

#### Estados propuestos

`Por redactar → Papel preparado → Entregada → Recibida → Pendiente de evaluación → Respuesta disponible → Respuesta revisada → Cerrada`

Ramas terminales: `Rechazada`, `No realizada`, `Cancelada`.

La respuesta revisada puede generar nuevas tareas; nunca modifica el plan automáticamente.

### Handoff

- equipo/usuario saliente, receptor, intervalo, episodios incluidos.
- riesgos, cambios y referencias a tareas, no copias.
- estado, recepción, discrepancias y resolución.

#### Estados propuestos

`Borrador → Preparado → Presentado → Recibido → Aceptado | Con discrepancia → Completo`

No puede marcarse `Completo` con una tarea crítica sin receptor.

### ProgressNoteDraft

Usar [[Borrador de evolución asistida]].

#### Estados propuestos

`En preparación → Borrador generado → Editado por médico → Registrado internamente → Copiado → Corregido`

- El borrador conserva referencias de trazabilidad a datos fuente y a su versión.
- Confirmar o corregir un `ClinicalEncounter` compone automáticamente un `ProgressNoteDraft` completo cuando el usuario posee la capacidad correspondiente.
- Existe un único SOAP por borrador, aunque el episodio tenga múltiples problemas: `S` y `O` provienen del encuentro y resultados confirmados, `A` es un solo bloque general con referencias a todos los problemas incluidos y `P` consolida las entradas de plan humano.
- Las cuatro secciones deben ser revisadas y guardadas por el usuario antes de registrar internamente o copiar.
- Regenerar nunca sobrescribe edición manual; crea una comparación o una nueva versión.
- `Copiado` es un evento, no una afirmación sobre la ficha oficial.

### Proyección de lectura para Modo visita

Modo visita no constituye una nueva entidad persistida. Es una proyección calculada en cada lectura desde:

- `Patient` y `HospitalEpisode` para identificación, tiempo y contexto de ingreso;
- `TreatmentCourse` para días de antimicrobiano;
- encuentros confirmados/corregidos para ingreso, trayectoria y estado actual;
- resultados e imágenes registrados para datos actuales y curvas;
- problemas, objetivos, `HumanPlanEntry`, tareas e interconsultas para pendientes y próximos pasos.

Un dato todavía no confirmado se muestra como ausencia explícita. La proyección nunca copia un valor histórico dentro del encuentro de hoy.

### ActivityEvent

Evento inmutable según [[Activity Event]]:

- actor, tiempo, ámbito, entidad, acción, versión previa/nueva, motivo.
- procedencia, sesión y dispositivo cuando sea pertinente.

La vista humana puede agrupar eventos, pero el registro de auditoría conserva granularidad.

### EvidenceRecommendation y Suggestion

Contexto separado del episodio asistencial:

- contenido versionado, población, fuente, vigencia y nivel de evidencia.
- sugerencia con entradas utilizadas, datos ausentes, advertencias y versión.
- estado `Generada en silencio`, `Vista`, `Descartada`, `Copiada como texto`, `Convertida explícitamente en tarea`.

No usar `Aceptada` para insinuar aprobación clínica. Una copia conserva su procedencia y se convierte en contenido humano solo después de edición/confirmación explícita.

## Invariantes de seguridad y consistencia

1. Toda entidad clínica contiene `episode_id`; las consultas verifican ese ámbito antes de leer o escribir.
2. Crear un episodio no clona relaciones desde otro episodio.
3. Los valores de ejemplo pertenecen a fixtures de demostración separados, nunca a valores por defecto del formulario.
4. Toda mutación exige versión esperada; un conflicto devuelve ambos valores.
5. Toda transición se valida en servidor y produce `ActivityEvent`.
6. Las correcciones agregan versión; no reescriben historia.
7. Un estado vacío no equivale a normal, negativo o ausente.
8. Un resultado no confirmado no alimenta una evolución registrada ni una sugerencia visible.
9. Una sugerencia nunca crea o cierra una tarea sin acción explícita.
10. Alta o traslado no elimina tareas: obliga a reconciliarlas.

## Consultas mínimas que el modelo debe soportar

- Censo por equipo con prioridad personal y conteos de riesgo operativo.
- Tareas críticas, vencidas, de hoy, en espera, huérfanas y por episodio/problema.
- Cambios desde la última revisión de un usuario.
- Resultados nuevos, no revisados y series comparables.
- Resumen de los cinco grupos de visita con procedencia.
- Encuentro actual y evolución longitudinal.
- Traspaso con tareas referenciadas y receptor actual.
- Historial de versiones y auditoría por episodio.

## Preguntas abiertas

- Terminología clínica inicial y licencias de CIE-10, SNOMED CT, LOINC y medicamentos.
- Definición de “hoy” y política de múltiples encuentros simultáneos.
- Qué campos personales se almacenarán si se autoriza un entorno real.
- Reglas exactas de retención, corrección y eliminación bajo normativa chilena.
- Necesidad de modo sin conexión y estrategia de sincronización.
- Granularidad inicial de imágenes y tratamientos sin integración hospitalaria.
- Capacidades finales por rol y centro.

## Extensión confirmada 0.9.0

### Ingreso estable por episodio

- `Patient` conserva identidad mínima. `HospitalEpisode` conserva la anamnesis y el estado de ingreso porque describen una hospitalización concreta.
- La proyección `admission_profile` agrupa enfermedad actual/manejo previo, antecedentes y tratamientos, contexto basal, signos vitales/examen y estabilidad.
- El agregado usa la misma versión optimista e instantánea histórica del episodio. `ClinicalEncounter` permanece separado y nunca hereda ni sobrescribe el ingreso.
- Las secciones compuestas solo pasan a registradas si al menos uno de sus valores está efectivamente presente.

### Estudios y procedimientos

- `imaging_records` conserva tipo, fecha opcional, estado `PENDING | PERFORMED | RESULT_AVAILABLE`, resultado, relevancia, versión, autor y tiempo.
- `imaging_capture_drafts` guarda un borrador por episodio/usuario. Confirmar crea el registro y elimina el borrador dentro de la misma transacción.
- Corregir agrega versión; no elimina ni reescribe la anterior.

### Prioridad de ronda

- `round_priorities` admite `HIGH | MEDIUM | LOW`; ausencia de fila equivale a `UNSET`.
- No existe motivo obligatorio. El cambio mantiene versión, usuario, episodio y auditoría.
- Orden de lectura confirmado: Alta, Media, Baja, Sin priorizar. Es una preferencia de ronda, no un score clínico.

### Propuestas

- Separar imágenes de procedimientos solo si sus ciclos de vida divergen durante el piloto.
- Una futura importación de antecedentes desde otra hospitalización debe ser explícita, seleccionable y reconciliada; nunca automática.

### Preguntas abiertas

- Campos mínimos para considerar el ingreso completo.
- Política futura de prioridad compartida.
- Estructura perioperatoria propia para Cirugía.

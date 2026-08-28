# Arquitectura reproducible de WardOS 0.9.0

## 1. Objetivo arquitectónico

I0–I7 implementan y prueban invariantes de identidad, episodio, gestión, encuentro clínico, laboratorio, composición asistida, continuidad, contingencia y evidencia silenciosa:

1. un usuario solo puede consultar episodios de un equipo al que pertenece;
2. un paciente nuevo comienza vacío y aislado;
3. toda mutación relevante deja auditoría en la misma transacción;
4. la interfaz distingue dato ausente de hallazgo normal.
5. un episodio comienza en borrador y puede completarse progresivamente;
6. una edición concurrente obsoleta se rechaza, nunca sobrescribe en silencio;
7. toda corrección y transición conserva revisión e historial;
8. alta, traslado o cancelación reconcilian el trabajo abierto sin eliminación física.

La arquitectura se mantiene deliberadamente pequeña para que una persona pueda ejecutarla, inspeccionarla y restaurarla. No intenta representar la arquitectura final de producción.

## 2. Decisión de stack

### Selección para el piloto

- Python 3.12.x.
- SQLite mediante `sqlite3` de la biblioteca estándar.
- servidor HTTP modular basado en `ThreadingHTTPServer`.
- HTML semántico, CSS y JavaScript sin dependencias de compilación.
- pruebas con `unittest` y clientes HTTP estándar.

### Motivos

- cero paquetes externos y cero descargas durante la instalación;
- versión reproducible y superficie de suministro reducida;
- SQLite es apropiado para almacenamiento local y prototipos que luego pueden migrar;
- el modelo relacional permite probar aislamiento, restricciones y transacciones;
- el cliente puede evolucionar o reemplazarse sin cambiar los contratos del dominio.

### Límite explícito

La documentación oficial de Python advierte que `http.server` no es un servidor de producción. Por eso I0 está limitado a loopback, datos ficticios y simulación. Antes de alojamiento se requiere una plataforma web de producción o un proxy/app server endurecido con HTTPS.

## 3. Vista de componentes

```text
Navegador
  ├── HTML/CSS/JS responsivo
  ├── memoria de sesión del cliente
  └── service worker: solo archivos estáticos
          │ HTTPS/HTTP local + JSON
          ▼
WardOSRequestHandler
  ├── enrutamiento
  ├── validación de origen y CSRF
  ├── cabeceras de seguridad
  ├── tamaño máximo del cuerpo
  └── traducción uniforme de errores
          │
          ├── security.py: contraseña, sesión, principal
          ├── repository.py: episodio y consultas acotadas
          ├── management.py: problemas, objetivos, plan y pendientes
          ├── clinical.py: encuentros, dispositivos y laboratorio
          └── audit.py: evento inmutable
                    │ transacción única
                    ▼
               SQLite
```

## 4. Flujo de una solicitud autenticada

1. El navegador envía la cookie `wardos_session` como `HttpOnly`.
2. El servidor calcula SHA-256 del token y busca el digest; el token crudo no se guarda.
3. La consulta de sesión exige usuario, membresía y equipo activos, además de expiración futura.
4. Una mutación exige que `X-CSRF-Token` coincida en tiempo constante con la sesión.
5. Si hay cabecera `Origin`, debe coincidir con `Host`.
6. El repositorio recibe un `SessionPrincipal`; no acepta un `team_id` elegido por el cliente.
7. Cada consulta une episodio, paciente, membresía y equipo.
8. Una escritura comienza con `BEGIN IMMEDIATE`.
9. Se escribe el dato y el `audit_event` dentro de la misma transacción.
10. Al fallar cualquier paso se ejecuta rollback y la API devuelve un `requestId`.

## 5. Modelo relacional I0–I3

### Identidad y ámbito

- `organizations`: ámbito institucional ficticio; `synthetic_only` está restringido a `1`.
- `care_teams`: equipo y servicio.
- `users`: identidad, hash y estado.
- `team_memberships`: relación usuario-equipo y capacidades JSON.
- `sessions`: digest de token, CSRF, expiración y revocación.

### Paciente y episodio

- `patients`: alias ficticio, edad opcional, confirmación ficticia y equipo.
- `hospital_episodes`: equipo, estado, versión optimista, tipo urgente/electivo y contexto progresivo.
- `round_priorities`: prioridad por usuario, no prioridad global; también usa versión optimista.
- `episode_intake_items`: campos progresivos y estado explícito de presencia/ausencia.
- `episode_revisions`: instantáneas inmutables del agregado paciente-episodio después de cada mutación.
- `episode_state_transitions`: historial inmutable de estado, nota y reconciliación del trabajo abierto.

### Trazabilidad

- `audit_events`: actor, equipo, acción, entidad, antes/después y request ID.
- `schema_migrations`: versiones aplicadas.

### Gestión I2

- `clinical_problems` y `clinical_problem_revisions`: problema principal, comorbilidad o complicación con estado, autoría y versión.
- `daily_objectives` y `daily_objective_revisions`: objetivo medible vinculado opcionalmente a un problema.
- `human_plan_entries` y `human_plan_revisions`: plan escrito por una persona, con procedencia humana explícita.
- `clinical_tasks` y `clinical_task_revisions`: pendiente operativo con un único responsable opcional, prioridad, fecha límite, nota de cierre libre opcional y versión.
- `clinical_task_state_transitions`: historial inmutable de cada cambio de estado.
- `clinical_task_dependencies`: grafo acíclico dentro del mismo episodio; terminar una tarea no completa sus dependientes.
- `consultation_task_details` y revisiones: metadatos del flujo de interconsulta en papel, separados del estado de la tarea.
- `episode_task_reconciliations`: decisión individual de retener, transferir o cancelar cada tarea abierta durante una transición del episodio.

### Clínica I3

- `clinical_encounters`, componentes y revisiones: encuentro con período explícito, autor, estado, versión e instantáneas históricas.
- `clinical_encounter_components` y revisiones: subjetivo, signos vitales, examen físico, balance, alimentación, tránsito, movilidad y observaciones de dispositivos, cada uno con estado de dato explícito.
- `device_type_catalog`, `clinical_devices` y revisiones: catálogo base más extensiones por equipo; un dispositivo retirado conserva su historia.
- `analyte_catalog`: analitos cuantitativos, cualitativos, ordinales o textuales, con catálogo base y extensiones por equipo.
- `lab_panel_templates` e ítems: paneles reutilizables que solo originan resultados después de confirmación explícita.
- `lab_results`, revisiones y transiciones: resultado individual versionado y flujo manual `AVAILABLE → REVIEWED → INCORPORATED`.
- `lab_panel_drafts` y revisiones: borrador persistente en el servidor; guardarlo no crea resultados.
- `lab_text_extraction_drafts` y revisiones: texto original, líneas propuestas y líneas no reconocidas; solo las seleccionadas y confirmadas crean resultados.

El examen físico previo no se inserta en el componente actual. La API puede devolverlo como referencia separada y rotulada; esta separación es parte del contrato, no una decisión visual.

La relación `patients.team_id` parece redundante con `hospital_episodes.team_id`, pero en I0 permite exigir igualdad en las consultas y detectar cruces accidentales. Una versión colaborativa deberá revisar si el paciente puede participar en múltiples episodios/equipos sin duplicarse.

### Migraciones

- `001_initial.sql`: identidad, ámbito, paciente, episodio, prioridad y auditoría.
- `002_i1_episode_lifecycle.sql`: versión, ingreso progresivo, revisiones, transiciones y retrocarga segura de episodios ficticios previos.
- `rollback/002_i1_episode_lifecycle.down.sql`: reversión mecánica destinada solo a bases descartables de desarrollo/prueba. No debe usarse como herramienta clínica porque elimina estructuras I1.
- `003_i2_management.sql`: problemas, objetivos, plan escrito por el profesional, pendientes, dependencias, interconsultas y reconciliación itemizada.
- `rollback/003_i2_management.down.sql`: reversión exclusivamente para bases sintéticas descartables; elimina estructuras I2 y no es una operación clínica.
- `004_simplify_task_model.sql`: retira ejecutor externo, horizonte, reevaluación y criterios tipados de cierre; conserva estados e historial.
- `rollback/004_simplify_task_model.down.sql`: reversión de desarrollo de la simplificación, probada sobre base temporal.
- `005_i3_clinical_encounters_labs.sql`: encuentros, componentes, dispositivos, catálogos, resultados y borradores persistentes.
- `rollback/005_i3_clinical_encounters_labs.down.sql`: reversión I3 solo para bases sintéticas descartables, probada antes de reaplicar.
- `015_current_hospital_treatments.sql`: tratamiento hospitalario consignado explícitamente, con versiones y estados; no representa prescripción ni se infiere desde el plan.

## 6. Estados y transiciones

Todo episodio nuevo comienza en `DRAFT`. El servidor acepta únicamente:

```text
DRAFT ──► ACTIVE ──► TRANSFER ──► ACTIVE
  │          │            │
  ├──────────┴────────────┼──► DISCHARGED
  └──────────┴────────────┴──► CANCELLED
```

`DISCHARGED` y `CANCELLED` son terminales para transiciones. La corrección documental conserva versiones y auditoría; una reapertura clínica futura requerirá decisión de dominio propia.

Traslado, alta y cancelación exigen reconciliación individual de cada tarea abierta. Primero se valida el conjunto completo; solo entonces una transacción cambia episodio, tareas, reconciliaciones y auditoría. La transición nunca borra tareas.

Estados de cada dato progresivo:

- `RECORDED`: existe un valor confirmado por el usuario;
- `MISSING`: dato requerido o esperado todavía faltante;
- `NOT_EVALUATED`: no se evaluó;
- `NOT_APPLICABLE`: no corresponde al episodio;
- `UNKNOWN`: se buscó o preguntó, pero se desconoce.

Ocultar un bloque en la interfaz no lo convierte en normal ni en evaluado.

Prioridad personal:

- `UNSET`: sin priorizar;
- `HIGH`: alta;
- `MEDIUM`: media;
- `LOW`.

La prioridad personal no equivale a gravedad médica automática.

### Estados I2

- problemas: `ACTIVE`, `EVALUATING`, `RESOLVED`, `INACTIVE_ERROR`;
- objetivos: `PROPOSED`, `ACTIVE`, `MET`, `NOT_MET`, `REFRAMED`, `CANCELLED`;
- tareas: `DRAFT`, `PENDING`, `IN_PROGRESS`, `WAITING`, `COMPLETED`, `CANCELLED`, `NOT_DONE`;
- interconsulta en papel: `DRAFTING`, `PAPER_READY`, `DELIVERED`, `RECEIVED`, `AWAITING_EVALUATION`, `RESPONSE_AVAILABLE`, `RESPONSE_REVIEWED`, `CLOSED`, con ramas `REJECTED`, `NOT_DONE` y `CANCELLED`.

Una tarea tiene un único responsable opcional y muestra `Sin asignación` cuando no existe. `Cerrar tarea` la lleva a `COMPLETED`, conserva autor y hora y admite una nota libre opcional; la reapertura es lógica y no elimina historial. Las sugerencias nunca crean o cierran tareas automáticamente.

### Estados I3

- encuentros: `DRAFT → CONFIRMED`; toda edición posterior crea una nueva versión y estado `CORRECTED`;
- dato clínico: `MISSING`, `RECORDED`, `NOT_EVALUATED`, `NOT_APPLICABLE`, `UNKNOWN`;
- dispositivos: `ACTIVE`, `MALFUNCTIONING`, `REMOVED`;
- laboratorio: `AVAILABLE → REVIEWED → INCORPORATED`, siempre mediante acción humana.

Las curvas agrupan únicamente el mismo analito y la misma unidad normalizada exacta. Pueden mostrar delta, porcentaje y dirección aritmética (`aumentó`, `disminuyó`, `se mantuvo`), pero el campo de evaluación clínica automática siempre es nulo. Una valoración `mejoró/empeoró/estable/incierto` solo puede ser escrita explícitamente por una persona.

## 7. Contratos HTTP

| Método | Ruta | Autenticación | CSRF | Resultado |
|---|---|---:|---:|---|
| GET | `/api/health` | No | No | Salud, versión y política; nunca datos de pacientes. |
| GET | `/api/setup-status` | No | No | Indica si falta crear el único acceso inicial. |
| POST | `/api/setup` | No; solo loopback y sin usuarios | Origen | Crea organización, equipo y usuario una sola vez. |
| GET | `/api/session` | Opcional | No | Estado de sesión y principal. |
| POST | `/api/session` | No | Origen | Inicia sesión y entrega cookie/CSRF. |
| DELETE | `/api/session` | Sí | Sí | Revoca la sesión y elimina cookie. |
| GET | `/api/episodes` | Sí | No | Censo limitado al equipo y usuario. |
| POST | `/api/episodes` | Sí | Sí | Crea paciente y episodio ficticios en `DRAFT`. |
| GET | `/api/episodes/{id}` | Sí | No | Devuelve solo un episodio accesible. |
| PATCH | `/api/episodes/{id}` | Sí | Sí | Corrige ingreso con `expectedVersion`, crea revisión y audita. |
| GET | `/api/episodes/{id}/history` | Sí | No | Entrega revisiones y transiciones accesibles. |
| POST | `/api/episodes/{id}/transitions` | Sí | Sí | Aplica una transición válida y reconcilia trabajo abierto. |
| PATCH | `/api/episodes/{id}/priority` | Sí | Sí | Actualiza prioridad con `expectedPriorityVersion` y audita. |
| GET | `/api/activity` | Sí | No | Eventos del equipo accesible. |
| GET | `/api/episodes/{id}/management` | Sí | No | Problemas, objetivos, plan y tareas de gestión. |
| GET | `/api/tasks?view=...` | Sí | No | Centro de pendientes acotado al equipo. |
| GET | `/api/tasks/{id}/history` | Sí | No | Revisiones, transiciones y reconciliaciones accesibles. |
| POST/PATCH | `/api/episodes/{id}/problems[/{problemId}]` | Sí | Sí | Crea o corrige problemas con versión/auditoría. |
| POST | `/api/episodes/{id}/problems/{problemId}/transitions` | Sí | Sí | Aplica transición permitida. |
| POST/PATCH | `/api/episodes/{id}/objectives[/{objectiveId}]` | Sí | Sí | Crea o corrige objetivos. |
| POST | `/api/episodes/{id}/objectives/{objectiveId}/transitions` | Sí | Sí | Aplica transición permitida. |
| POST/PATCH | `/api/episodes/{id}/plans[/{planId}]` | Sí | Sí | Crea o corrige el plan escrito por el profesional. |
| POST | `/api/episodes/{id}/hospital-treatments` | Sí | Sí | Registra tratamiento hospitalario actual explícito. |
| PATCH | `/api/hospital-treatments/{id}` | Sí | Sí | Cambia estado con versión y auditoría. |
| POST/PATCH | `/api/episodes/{id}/tasks[/{taskId}]` | Sí | Sí | Crea o corrige tareas. |
| POST | `/api/episodes/{id}/tasks/{taskId}/transitions` | Sí | Sí | Cambia estado, completa o reabre lógicamente. |
| POST | `/api/episodes/{id}/tasks/{taskId}/dependencies` | Sí | Sí | Agrega dependencia válida sin ciclos. |
| POST | `/api/episodes/{id}/consultations` | Sí | Sí | Crea interconsulta como tarea en papel. |
| POST | `/api/episodes/{id}/consultations/{taskId}/transitions` | Sí | Sí | Avanza el flujo físico de interconsulta. |
| GET | `/api/episodes/{id}/clinical` | Sí | No | Encuentros, dispositivos, catálogos, resultados, curvas y borradores I3 acotados al equipo. |
| POST | `/api/episodes/{id}/encounters` | Sí | Sí | Crea un encuentro vacío con período explícito. |
| PATCH | `/api/encounters/{id}` | Sí | Sí | Guarda un borrador con versión optimista. |
| POST | `/api/encounters/{id}/confirm` | Sí | Sí | Confirma un borrador no vacío. |
| POST | `/api/encounters/{id}/correct` | Sí | Sí | Registra una corrección versionada con motivo. |
| GET | `/api/encounters/{id}/history` | Sí | No | Versiones del encuentro accesibles al equipo. |
| POST/PATCH | `/api/episodes/{id}/devices`, `/api/devices/{id}` | Sí | Sí | Registra o cambia estado de un dispositivo sin borrarlo. |
| POST | `/api/episodes/{id}/lab-results` | Sí | Sí | Registra un resultado individual solo con confirmación humana. |
| PATCH | `/api/lab-results/{id}` | Sí | Sí | Corrige un resultado y conserva la versión anterior. |
| GET | `/api/lab-results/{id}/history` | Sí | No | Revisiones y transiciones del resultado. |
| POST | `/api/lab-results/{id}/transitions` | Sí | Sí | Avanza el flujo manual del resultado. |
| POST/PATCH | `/api/episodes/{id}/lab-panel-drafts`, `/api/lab-panel-drafts/{id}` | Sí | Sí | Crea o guarda un panel sin originar resultados. |
| POST | `/api/lab-panel-drafts/{id}/confirm` | Sí | Sí | Crea resultados solo para las entradas escritas y confirmadas. |
| POST | `/api/episodes/{id}/lab-text-drafts` | Sí | Sí | Propone extracción estricta y conserva lo no reconocido. |
| POST | `/api/lab-text-drafts/{id}/confirm` | Sí | Sí | Crea solo las líneas seleccionadas y confirmadas. |

Todas las respuestas de API contienen `Cache-Control: no-store` y `X-Request-ID`.

### Filtros del censo

`GET /api/episodes` admite `q`, `status`, `carePathway` y `priority`. El repositorio aplica los filtros después de acotar por membresía y equipo; ningún parámetro puede ampliar el ámbito.

### Capacidades

- `episode:read`: censo, detalle e historial;
- `episode:create`: ingreso desde cero;
- `episode:update`: corrección y transición;
- `priority:update:self`: prioridad personal;
- `audit:read:team`: actividad accesible del equipo.
- `management:read`: consulta del agregado I2 y centro de pendientes;
- `problem:write`, `objective:write`, `plan:write`, `task:write`, `consultation:write`: mutaciones I2 separadas por capacidad.
- `clinical:read`: consulta del agregado I3 e historiales;
- `encounter:write`: encuentros, componentes y dispositivos;
- `lab:write`: analitos, resultados, paneles y extracciones confirmadas.

La membresía activa sigue siendo obligatoria además de la capacidad.

## 8. Normalización, concurrencia y conflicto

- alias: se recorta, 2–80 caracteres;
- edad: `null` o entero 18–120;
- tipo: exactamente `URGENT` o `ELECTIVE`;
- fecha: ISO `YYYY-MM-DD`, no futura;
- causa: `null` o texto hasta 500 caracteres;
- ubicación: `null` o texto hasta 80 caracteres;
- confirmación ficticia: booleano `true`, no valor truthy ambiguo;
- prioridad alta/crítica: motivo no vacío hasta 200 caracteres.
- toda corrección: `expectedVersion` entero positivo igual a la versión vigente;
- toda prioridad: `expectedPriorityVersion` igual a la versión personal vigente;
- transición: estado objetivo permitido, y reconciliación obligatoria si hay trabajo abierto.

Los valores `null` no se convierten en las cadenas `"null"` o `"None"`.

Un desajuste de versión produce HTTP 409. El cliente recarga el episodio actual y obliga a revisar la diferencia; no reintenta una escritura clínica automáticamente.

## 9. Concurrencia y conexiones

- cada solicitud abre su propia conexión;
- las conexiones se cierran al salir del bloque `with` mediante `ClosingConnection`;
- `busy_timeout` espera hasta cinco segundos por un bloqueo;
- WAL permite lectores mientras existe un escritor;
- `synchronous=FULL` prioriza durabilidad;
- toda escritura utiliza `BEGIN IMMEDIATE` para detectar contención al inicio.

SQLite es suficiente para el piloto individual. La colaboración, mayor concurrencia o alojamiento distribuido justificarán evaluar PostgreSQL.

## 10. PWA y caché

El service worker puede almacenar:

- `/`;
- CSS;
- JavaScript;
- manifiesto;
- ícono.

No intercepta solicitudes que comienzan con `/api/`. El cliente no usa `localStorage`, IndexedDB ni almacenamiento clínico persistente en el navegador.

## 11. Estado y evolución prevista

- I0–I7 están construidos y cubiertos por pruebas automáticas.
- I2 incluye problemas, objetivos, plan humano, pendientes, dependencias, interconsultas y resumen de cinco bloques.
- I3 incluye encuentros, examen actual sin herencia, dispositivos, laboratorio manual, curvas aritméticas y borradores persistentes.
- I4 incorpora resumen breve/completo, cursos antimicrobianos, imágenes y evolución SOAP trazable. Solo usa fuentes confirmadas y la copia nunca equivale a registro oficial.
- I5 incorpora marcas personales de revisión, contexto legible de conflictos y traspasos auditados con fotografía de pendientes.
- Antes de alojar: sustituir/endurecer servidor, HTTPS, secretos, observabilidad y base gestionada según contexto.

## 12. Contratos I4

- `GET /api/episodes/{id}/composition` entrega el resumen de cinco bloques, cursos, imágenes, encuentros elegibles y borradores.
- Las mutaciones de antimicrobianos, imágenes y evoluciones exigen versión esperada y dejan revisión más auditoría en la misma transacción.
- El compositor acepta exclusivamente encuentros `CONFIRMED` o `CORRECTED`; Objetivo solo incorpora laboratorios `REVIEWED`/`INCORPORATED`.
- Cada oración generada contiene `sourceRefs` y una instantánea versionada de origen.
- Los campos editados por el profesional son persistentes. `COPIED` conserva hash y evento de copia con `official_registration = 0`.
- El cliente escribe primero en el portapapeles y solo después registra el evento; un fallo del portapapeles no produce auditoría falsa.
- Las sugerencias permanecen separadas del plan humano y del cuerpo SOAP; I7 permite habilitarlas explícitamente sin convertirlas en contenido médico.

## 13. Contratos I5

- `episode_user_reviews` guarda hasta qué evento vio cada usuario; no reemplaza ni recorta `audit_events`.
- La frontera usa el identificador/orden del evento, evitando perder cambios ocurridos dentro del mismo segundo.
- Todo HTTP 409 intenta informar última acción, autor y momento conocidos sin reintentar la escritura.
- La responsabilidad principal tiene una versión separada de la versión clínica del episodio.
- Un traspaso conserva responsable anterior/nuevo, autor, momento, resumen y fotografía JSON de tareas abiertas.
- La transacción de traspaso solo cambia responsabilidad; pruebas comparan conteos de problemas, encuentros y laboratorios antes/después.

## 14. Contratos I6

- `workflow_metric_events` conserva inicio/término de preparación de visita y exportaciones sin telemetría externa.
- `GET /api/episodes/{id}/round-sheet` y `GET /api/round-sheet` producen HTML A4 autenticado, versionado y `no-store`.
- La hoja deriva del mismo resumen de cinco bloques y conserva `Sin registrar`; nunca se declara ficha oficial.
- Los ensayos de rendimiento, contraste y restauración usan bases o copias temporales y no alteran contenido clínico activo.

## 15. Contratos I7

- `evidence_library_settings` controla activación por equipo y usa versión optimista. La ausencia de fila equivale a desactivada.
- `evidence_library_entries` registra ficha, versión, fecha, hash, pregunta, fuerza, fuente, concordancia MINSAL, riesgos, urgencia, datos esenciales/opcionales y estado de comité.
- `evidence/library-intake-manifest.json` inventaría mecánicamente las 43 fichas por ruta y hash. Un archivo sin versión, fecha de revisión o estado queda referenciable pero no activable; el catálogo nunca completa metadatos por inferencia.
- `clinical_suggestion_evaluations` es un registro inmutable de la evaluación. No posee claves foráneas ni rutas de escritura hacia `human_plan_entries`, `evolution_drafts` o `clinical_tasks`.
- El motor solo selecciona un problema `ACTIVE`, un encuentro `CONFIRMED`/`CORRECTED`, plan humano existente y laboratorios `REVIEWED`/`INCORPORATED`.
- Si falta una clave esencial, persiste una evaluación `WITHHELD_MISSING_DATA` con recomendación nula y devuelve `suggestion: null`.
- El estado de comité es metadato de biblioteca. No existe endpoint de aprobación del caso, firma o supervisión.
- `GET /api/episodes/{id}/evidence` consulta configuración, fichas y evaluaciones; `PATCH /api/evidence/settings` configura; `POST /api/episodes/{id}/evidence/evaluate` evalúa por acción explícita.
- Las capacidades se separan en `evidence:read`, `evidence:evaluate` y `evidence:configure`.

## 16. Contratos del ingreso clínico y correcciones de Ronda 1

- La identidad mínima pertenece a `Patient`; la anamnesis, antecedentes, contexto social, signos vitales y examen del ingreso pertenecen a `HospitalEpisode` porque describen una hospitalización concreta.
- El ingreso es estable, progresivo y versionado. Una evolución diaria se guarda en `ClinicalEncounter` y nunca sobrescribe ni hereda el ingreso.
- `admission_profile` es una proyección anidada del episodio para la interfaz y Modo visita; la instantánea de cada revisión preserva el estado completo.
- Las secciones compuestas solo se marcan registradas si contienen al menos un valor real. Todos sus campos vacíos siguen siendo ausencia explícita.
- `imaging_capture_drafts` guarda un único borrador por episodio y usuario con versión optimista; confirmar un estudio crea el registro versionado y elimina el borrador en la misma transacción.
- Un estudio conserva tipo, fecha, estado del flujo (`PENDING`, `PERFORMED`, `RESULT_AVAILABLE`), resultado y relevancia clínica explícita. La corrección agrega versión y no elimina la anterior.
- La prioridad de ronda usa `HIGH`, `MEDIUM` o `LOW`; la ausencia de fila equivale a `UNSET`. No almacena justificación obligatoria y cada cambio conserva auditoría.
- El orden `PRIORITY` es explícito: alta, media, baja y sin priorizar; no reemplaza alarmas clínicas, tareas críticas ni juicio profesional.

La especificación de campos, comportamiento visual, decisiones y preguntas abiertas se encuentra en `docs/CLINICAL_INTAKE_R1.md`.

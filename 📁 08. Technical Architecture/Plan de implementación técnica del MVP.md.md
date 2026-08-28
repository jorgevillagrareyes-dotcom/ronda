# Plan de implementación técnica del MVP

**Versión:** 0.5  
**Estado:** I0–I7 construidos; flujo corregido 0.8.2 y piloto sintético de ocho casos completado  
**Última actualización:** 10-08-2026

## Objetivo

Convertir [[Especificación funcional construible del MVP]] en entregas verticales verificables. Cada incremento debe producir un flujo utilizable con datos ficticios, no solo componentes aislados.

## Decisiones confirmadas que condicionan el plan

- Gestión antes que recomendaciones.
- Aplicación independiente del sistema hospitalario.
- Datos ficticios durante diseño y pruebas de concepto.
- Sin supervisión o aprobación clínica interna.
- Trazabilidad, aislamiento por episodio y ausencia de datos inventados.
- La evolución asistida usa únicamente datos confirmados.
- El primer piloto será individual y se entregará como aplicación web cómoda de usar desde el celular.
- I0 a I7 utilizan exclusivamente pacientes ficticios, con casos de cirugía urgente y electiva.

## Preguntas técnicas que se mantienen abiertas

- Alojamiento de la aplicación web: nube, centro controlado o entorno local.
- Evolución móvil posterior: PWA, aplicación nativa o combinación.
- Conexión permanente o modo degradado/sin conexión.
- Proveedor de identidad, base de datos y tecnologías definitivas para un despliegue posterior con datos autorizados. El piloto local ya fijó Python 3.12, SQLite y cliente web sin dependencias de compilación en [[ADR-005 - Arquitectura del piloto web I0]].

Estas preguntas bloquean el despliegue clínico y la arquitectura de producción, pero no el piloto local con datos ficticios ni el diseño de contratos, estados y pruebas de dominio.

## Propuesta de estrategia

- Arquitectura modular en una sola aplicación desplegable durante el MVP.
- API y base de datos transaccional como fuente del estado de WardOS.
- Separación lógica estricta entre gestión, composición de texto y evidencia.
- Interfaces y eventos internos que permitan extraer servicios solo si el uso lo exige.
- Entornos separados para desarrollo, prueba clínica simulada y, en el futuro, producción autorizada.

No se recomienda comenzar con microservicios: los límites deben existir en el código y el modelo sin agregar complejidad operativa prematura.

## Incrementos verticales

### I0 — Cimientos y seguridad de datos sintéticos

**Estado de implementación:** construido; pruebas automáticas aprobadas y validación visual manual pendiente. Véase [[I0 - Cimientos del piloto web individual]] y [[ADR-005 - Arquitectura del piloto web I0]].

**Incluye**

- repositorio, integración continua y ambientes;
- esquema inicial, migraciones y fixtures ficticios separados;
- autenticación básica, sesión, equipo y capacidades;
- auditoría mínima y manejo uniforme de errores;
- pruebas automáticas de aislamiento entre episodios;
- diseño base accesible y navegación vacía.

**Salida verificable**

Un usuario ficticio accede solo a su equipo, crea un ámbito vacío y toda mutación deja auditoría. Ningún formulario trae datos clínicos por defecto.

### I1 — Censo, episodio e ingreso desde cero

**Estado de implementación:** núcleo técnico construido y con pruebas automáticas aprobadas. El recorrido sintético reproducible con dos episodios y reconciliación de tareas fue aprobado; validación visual en navegador real, prueba clínica por el fundador y cierre de accesibilidad siguen pendientes.

**Incluye**

- MVP-02, MVP-03 y MVP-04;
- episodio mínimo, ingreso parcial y lista de faltantes;
- prioridad personal y motivo;
- alta, traslado y cancelación con historial;
- búsqueda, filtros y estados vacíos.

**Salida verificable**

El usuario crea dos pacientes ficticios y demuestra que sus datos no se mezclan. Puede priorizarlos, abrirlos y completar el ingreso progresivamente.

**Implementado en el piloto local**

- episodio nuevo en `DRAFT`, sin vía clínica obligatoria ni datos inventados;
- ingreso progresivo con estados explícitos `RECORDED`, `MISSING`, `NOT_EVALUATED`, `NOT_APPLICABLE` y `UNKNOWN`;
- búsqueda y filtros por texto, estado, vía clínica y prioridad personal;
- edición optimista por versión con conflicto HTTP 409, sin sobrescritura silenciosa;
- transiciones válidas a activo, traslado, alta o cancelación, con nota, reconciliación de trabajo abierto e historial inmutable;
- revisiones del agregado paciente-episodio y auditoría en la misma transacción;
- control de capacidades y aislamiento por equipo en lectura y escritura;
- migración I1 reversible para desarrollo/pruebas con datos exclusivamente ficticios.

**Pendiente para declarar la salida completa**

- recorrer el guion visual en escritorio y móvil;
- recorrer el flujo con el fundador usando al menos dos episodios ficticios y vocabulario clínico realista;
- verificar navegación por teclado, foco, contraste y lectores de pantalla en el flujo ampliado;
- validar con usuario clínico el orden y vocabulario del ingreso progresivo.

### I2 — Problemas, plan y pendientes

**Estado de implementación:** núcleo funcional simplificado en el piloto `0.4.0` y cubierto dentro de una suite total de 52 pruebas. Permanecen la validación visual/móvil por el fundador y ajustes derivados del uso simulado.

**Incluye**

- MVP-06 y MVP-07;
- problemas, objetivos, plan humano y tareas;
- responsables, cierre, dependencias, espera, reapertura y detección de huérfanos;
- centro de pendientes y actividad operativa.

**Salida verificable**

El usuario convierte un plan en tareas sin duplicarlas y distingue acción ejecutada de resultado revisado y decisión tomada.

**Implementado en el piloto local**

- problemas, objetivos, plan humano y pendientes con estados exactos del modelo, versiones, revisiones y auditoría;
- tareas con un responsable opcional, prioridad/razón, plazo, cierre único con nota libre opcional y reapertura lógica;
- dependencias acíclicas sin cierre en cascada;
- centro de pendientes con contadores y vistas operativas;
- interconsulta como tarea en papel, separando entrega, recepción, respuesta disponible, respuesta revisada y cierre;
- reconciliación itemizada y atómica al trasladar, dar de alta o cancelar un episodio;
- separación por capacidades y aislamiento de equipo en repositorio y API;
- resumen de visita que incorpora el conteo/período de encuentros y resultados I3 realmente registrados;
- interfaz funcional para crear, editar y transicionar cada agregado I2;
- migraciones `003_i2_management.sql` y `004_simplify_task_model.sql`, ambas con reversión probada solo en bases sintéticas descartables.

**Decisiones temporales explícitas**

- La vista `Nuevos` del centro de pendientes significa tareas en `DRAFT`; su definición final permanece abierta.
- La detección de huérfanos usa ausencia de responsable; el contrato colaborativo de receptor se completará en I5.
- Días de antibiótico, imágenes y tratamiento longitudinal continúan `Sin registrar` hasta contar con modelo propio; no se infieren desde texto libre.

**Pendiente para declarar la salida completa**

- validación visual en escritorio y móvil, teclado, foco y contraste;
- prueba de jornada por el fundador con casos ficticios urgentes y electivos;
- revisar el significado final de `Nuevos` y el vocabulario de los filtros;
- comprobar si el orden de formularios refleja el flujo real de una residencia de cirugía.

### I3 — Evaluación diaria y laboratorio

**Estado de implementación:** construido en el piloto `0.4.0`; migración activa aplicada con respaldo previo e integridad SQLite `ok`. Suite completa: 52/52. La validación con el navegador controlado quedó impedida por una ruta interna faltante del entorno Codex; se mantiene como control pendiente, no como defecto conocido de WardOS.

**Incluye**

- MVP-08 y MVP-09;
- encuentro diario, subjetivo, signos vitales y examen físico;
- entrada individual, por panel y texto pegado;
- confirmación, corrección, revisión y series comparables;
- recuperación local/servidor de borradores según arquitectura elegida.

**Salida verificable**

El usuario registra una evaluación completa, recupera un borrador interrumpido y revisa una curva sin que el sistema interprete clínicamente la tendencia.

**Implementado en el piloto local**

- `ClinicalEncounter` con período explícito, autor, `DRAFT → CONFIRMED → CORRECTED`, control optimista e historial;
- encuentro nuevo completamente vacío y examen anterior como referencia separada no copiada;
- subjetivo, signos vitales por dato, examen dirigido, balance, alimentación, tránsito, movilidad y observaciones de dispositivos;
- catálogo extensible de dispositivos y registro dinámico de heridas, drenajes, sondas, ostomías y accesos;
- catálogo extensible de analitos y paneles base;
- ingreso individual, panel persistente y texto pegado estricto con líneas no reconocidas visibles;
- cero resultados desde panel/texto antes de confirmación humana explícita;
- estados manuales `AVAILABLE → REVIEWED → INCORPORATED`, corrección e historial de resultados;
- curvas separadas por unidad exacta con delta y dirección aritmética, sin evaluación clínica automática;
- aislamiento por equipo, CSRF, capacidades separadas, auditoría en transacción y borradores persistentes en servidor;
- migración `005_i3_clinical_encounters_labs.sql` con rollback/reaplicación en base temporal.

**Pendiente para declarar la validación clínica visual completa**

- recorrido de escritorio y móvil por el fundador con caso quirúrgico urgente y electivo ficticios;
- revisión de densidad, orden de campos y profundidad del examen por patología;
- verificación con lector de pantalla y tabulación completa del formulario I3;
- repetir capturas y prueba de botones cuando el controlador de navegador esté disponible.

### I4 — Resumen, visita y evolución asistida

**Estado al 2026-08-10:** implementado y cubierto por 59 pruebas automáticas en la versión 0.5.0; revisión visual clínica real pendiente por indisponibilidad del controlador de navegador.

**Incluye**

- MVP-05, MVP-10 y MVP-11;
- resumen de cinco grupos, presentaciones breve/completa;
- compositor SOAP trazable;
- edición, versionado, registro interno y copia;
- advertencias de datos ausentes y discrepancias con el plan.

**Salida verificable**

El usuario prepara la visita y genera un texto completo. Modificar el plan después no sobrescribe el texto: produce una discrepancia visible o nueva versión.

**Entregado:** resumen breve/completo de cinco bloques; cursos antimicrobianos con día calculado solo desde inicio registrado; imágenes versionadas; compositor SOAP de tres formatos; trazabilidad por oración; advertencias de ausencia; edición, persistencia, historial, registro interno y copia no oficial auditada. Migración reversible `006_i4_visit_evolution.sql`.

### I5 — Colaboración, actividad y continuidad

**Estado al 2026-08-10:** implementado en versión 0.6.0 y cubierto por 65 pruebas automáticas.

**Incluye**

- MVP-12, MVP-13 y MVP-14;
- cambios desde última revisión, conflictos de edición y correcciones;
- traspaso con receptor y discrepancias;
- circuito de interconsulta en papel.

**Salida verificable**

Dos usuarios ficticios trabajan concurrentemente sin sobrescritura silenciosa y traspasan tareas críticas sin crear duplicados.

**Entregado:** actividad desde frontera personal de revisión; advertencia de desactualización; conflicto 409 con última acción/actor/momento; responsable principal con versión independiente; traspaso auditado y fotografía de pendientes sin mutación clínica. Migración reversible `007_i5_continuity.sql`.

### I6 — Contingencia, calidad y piloto simulado

**Estado de implementación:** construido en versión `0.7.0` y revalidado dentro de `0.8.0`; 71 pruebas al cierre propio y 78 en la compuerta acumulada I0–I7. La revisión visual con navegador real permanece pendiente por indisponibilidad del controlador.

**Incluye**

- MVP-15;
- exportación imprimible con marca temporal;
- copias, restauración probada y observabilidad;
- accesibilidad, navegación por teclado y rendimiento;
- ejecución completa de criterios y escenarios;
- instrumentación de métricas sin contenido identificable.

**Salida verificable**

Un ejercicio simulado completa jornada, visita, evolución, resultado, interconsulta, traspaso y alta; además demuestra recuperación de un fallo y restauración de datos.

### I7 — Evidencia silenciosa y desacoplada

**Estado de implementación:** primer corte construido en versión `0.8.0`, con biblioteca desactivada por defecto, una ficha versionada de apendicitis en estado `DRAFT`, evaluación explícita, retención por datos esenciales ausentes y separación técnica/visual del plan humano. No equivale a validación clínica de la ficha ni completa la biblioteca de patologías.

**Incluye**

- MVP-16;
- biblioteca versionada y deshabilitable;
- sugerencias en modo silencioso con fuentes y datos ausentes;
- metadatos preparados para validación/rechazo futuro por comité, sin flujo de aprobación operativa;
- propuestas visibles en panel separado para evaluación profesional, sin conversión automática a texto, plan o tarea.

**Salida verificable**

Apagar o retirar el módulo no afecta censo, tareas, visita, evolución ni contingencia. Una ausencia esencial retiene la recomendación y las pruebas demuestran que evaluar no altera planes ni tareas.

## Dependencias críticas

| Capacidad | Requiere antes |
|---|---|
| Tareas por paciente | identidad, equipo y episodio |
| Resumen de visita | episodio, problemas, encuentro, resultados y tareas |
| Evolución asistida | encuentro confirmado, plan humano y trazabilidad de fuentes |
| Traspaso | tareas, responsables, actividad y usuarios |
| Curvas | resultados confirmados, unidades y regla de comparabilidad |
| Sugerencias | contenido versionado, datos confirmados y separación de contextos |

## Trabajo transversal por incremento

Cada incremento debe incluir:

- modelo y migración reversible;
- autorización por capacidad y ámbito;
- auditoría y versionado;
- estados vacíos, error, carga, conflicto y sin conexión si aplica;
- pruebas unitarias de transiciones;
- pruebas de integración del flujo;
- prueba de aislamiento entre episodios;
- accesibilidad esencial;
- documentación de decisión si cambia alcance, seguridad o responsabilidad.

## Puertas de calidad

### Antes de fusionar una capacidad

- criterios de aceptación trazados a un identificador MVP;
- revisión de datos inventados, valores por defecto y cruces de episodio;
- transiciones inválidas rechazadas en servidor;
- ninguna eliminación física de contenido clínico;
- interfaz deja clara la procedencia y el estado.

### Antes del piloto simulado

- I0 a I7 terminados en su alcance técnico de piloto sintético; interfaz simplificada del espacio del paciente disponible en la versión `0.8.1`;
- cero defectos conocidos que mezclen pacientes, pierdan datos o silencien tareas críticas;
- restauración y recuperación de borradores demostradas;
- simulación con internos y médicos generales usando casos ficticios;
- métricas de [[Métricas del MVP de gestión]] instrumentadas y con definición estable;
- plan de incidentes y responsable técnico definidos.

### Antes de cualquier dato real

Esta puerta no forma parte del piloto simulado. Requiere, como mínimo:

- decisión explícita sobre rol oficial de WardOS y responsables institucionales;
- evaluación jurídica chilena de datos sensibles y base de tratamiento;
- modelo de amenazas, control de acceso, cifrado, auditoría y retención;
- acuerdos con centro, soporte, continuidad e incidentes;
- evaluación regulatoria de las funciones de apoyo clínico;
- validación clínica y de usabilidad aprobada por la gobernanza correspondiente.

## Matriz de pruebas prioritaria

| Riesgo | Prueba mínima automatizada | Prueba de escenario |
|---|---|---|
| Datos de otro paciente | consultas con dos episodios y permisos cruzados | crear paciente nuevo tras editar otro |
| Hallazgo inventado | generador con campos vacíos | evolución con examen no evaluado |
| Tarea falsamente cerrada | transición contra criterio de cierre | examen solicitado pero no revisado |
| Sobrescritura concurrente | versiones optimistas | dos usuarios editan el mismo plan |
| Resultado confundido con decisión | estados separados | resultado disponible sin interpretación |
| Sugerencia confundida con plan | separación de esquema y UI | sugerencia rechazada/biblioteca apagada |
| Pérdida de continuidad | invariantes de receptor | traspaso con tarea crítica huérfana |
| Pérdida de borrador | recuperación tras interrupción | caída durante evolución |

## Entregables de diseño previos a código de cada incremento

- flujo principal y variantes;
- estados vacíos, incompletos, de error y conflicto;
- contrato de datos y permisos;
- texto clínico y mensajes de seguridad;
- criterios de aceptación observables;
- caso sintético que recorra el flujo.

## Próximas decisiones solicitadas al fundador

1. Alojamiento inicial de la aplicación web y recursos técnicos disponibles.
2. Necesidad de funcionamiento sin conexión o tolerancia a conectividad intermitente.
3. Elección posterior entre PWA, aplicación móvil nativa o ambas, después de validar la experiencia web móvil.
4. Validación clínica/UX observada por el fundador con casos ficticios propios y medición de tiempo humano de preparación de visita.
5. Constitución del comité que valida fichas antes de activar sugerencias.

## Estado corregido del piloto 0.8.2

- Dos acciones principales por paciente: **Evolucionar** y **Modo visita**.
- El SOAP es salida automática, editable y trazable de un encuentro confirmado; no es una tercera acción.
- Modo visita es una proyección viva del último dato confirmado, pendientes y plan humano; no tiene botón “generar”.
- Piloto automatizado: ocho casos ficticios, 23 días-paciente, 28 resultados por tres vías de laboratorio, 23 borradores SOAP y tres tareas vencidas visibles; sin herencia cruzada e integridad SQLite `ok`.
- Validación real: escritorio y ancho móvil de 390 px sin desborde del diálogo; recuperación clara al detener/reiniciar el servidor.
- Biblioteca: 44 fichas inventariadas, una sola activa en la aplicación; nueve fichas priorizadas quedaron con 17 secciones y estado explícito no validado.

## Relación con el roadmap existente

[[Backlog del MVP de gestión]] conserva la prioridad por épicas. Este plan la transforma en incrementos verticales con condiciones de salida y no modifica por sí solo decisiones confirmadas.

# Especificación funcional construible del MVP

**Versión:** 0.3  
**Estado:** Línea base corregida; I0–I7 construidos en el piloto sintético  
**Última actualización:** 10-08-2026

## Propósito

Traducir las decisiones de producto de Fase 1 a una especificación que un equipo pueda diseñar, implementar y probar. Esta nota no reemplaza las fichas clínicas ni los modelos detallados: los enlaza y define cómo deben integrarse en el primer producto utilizable.

## Autoridad y clasificación

1. [[WardOS Constitution]] y los ADR aceptados prevalecen sobre esta nota.
2. [[Fase 1 - Fundamentos del producto]] conserva el mapa de decisiones del producto.
3. Los apartados rotulados **Decisión confirmada** son requisitos obligatorios ya acordados.
4. Los apartados rotulados **Propuesta para congelar** constituyen una línea base construible, pero no pasan a ser decisiones confirmadas hasta su validación.
5. Las **Preguntas abiertas** no deben resolverse por inferencia durante la implementación.

## Resultado que debe producir el MVP

Al iniciar una jornada, un usuario autorizado debe poder crear o abrir su censo, decidir a quién evaluar primero, reconstruir la situación de cada paciente, registrar la evaluación actual, convertir el plan humano en trabajo trazable, redactar una evolución asistida y entregar el trabajo abierto sin perder autoría ni contexto.

WardOS no ejecuta conductas clínicas, no reemplaza el registro hospitalario y no presenta contenido generado como observado.

## Decisiones confirmadas que delimitan el producto

- Usuarios iniciales: internos de medicina y médicos generales; médicos especialistas también pueden acceder al alcance quirúrgico.
- Sistema de asistencia y gestión del paciente hospitalizado, aplicable transversalmente a servicios con hospitalización.
- Primera versión clínica para adultos, comenzando por Cirugía.
- Uso individual posible, con modelo preparado para colaboración en equipo.
- Visibilidad de cambios, pendientes, autoría y responsables.
- Sin módulo de supervisión, firma o aprobación clínica dentro de WardOS.
- Prioridad funcional: pendientes olvidados, preparación de visita e información dispersa entre equipos.
- MVP independiente del sistema hospitalario; el registro hospitalario continúa como fuente oficial.
- Gestión primero; evidencia y sugerencias clínicas como componente separado y deshabilitable.
- Ingreso de un paciente nuevo siempre vacío, aislado de otros pacientes y sin datos inventados, clonados o heredados.
- Evolución escrita por el médico, con borrador asistido únicamente desde datos ingresados o confirmados.
- Laboratorio extensible con ingreso individual, por panel o texto pegado sujeto a confirmación, además de valores históricos y curvas.
- Datos ficticios y no identificables durante diseño, demostración y pruebas de concepto.
- Primer piloto individual, implementado como aplicación web utilizable desde celular.
- Casos ficticios iniciales de cirugía urgente y electiva; I0 a I6 no usarán datos reales.

## Propuesta para congelar: alcance funcional del MVP

La siguiente tabla es la línea base recomendada. Los identificadores se usarán para trazabilidad, diseño y pruebas.

| ID | Capacidad | Resultado mínimo observable |
|---|---|---|
| MVP-01 | Acceso | El usuario inicia y cierra sesión; el sistema identifica autor y ámbito de acceso. |
| MVP-02 | Censo manual | Crear, buscar, ordenar y abrir episodios hospitalarios ficticios; registrar ubicación y estado del episodio. |
| MVP-03 | Ingreso desde cero | Crear un episodio mínimo y completar el ingreso sin precargar información clínica no confirmada. |
| MVP-04 | Priorización personal | Asignar prioridad y motivo visible para ordenar la visita propia sin alterar la prioridad de otros usuarios. |
| MVP-05 | Espacio del paciente | Ver identidad/contexto, trayectoria, estado actual, resultados y trabajo abierto en un único espacio coherente. |
| MVP-06 | Problemas y objetivos | Mantener problemas activos/resueltos, plan humano y objetivos diarios vinculados. |
| MVP-07 | Pendientes | Crear, asignar, seguir, cerrar, cancelar y reabrir tareas con responsable único opcional, prioridad y plazo opcional. |
| MVP-08 | Evolucionar | Registrar los datos del día —subjetivo, signos vitales, examen físico, balance, laboratorio, imágenes y otros componentes— y confirmar el encuentro con autoría. |
| MVP-09 | Laboratorio | Ingresar resultados por tres métodos, confirmarlos, consultar valores y visualizar series comparables. |
| MVP-10 | Modo visita | Mostrar en vivo la presentación completa desde el último dato confirmado: identificación/tiempo, historia/contexto, estado actual y pendientes/plan, con ausencias explícitas y una síntesis breve incluida. |
| MVP-11 | SOAP como salida de Evolucionar | Al confirmar o corregir el encuentro, componer automáticamente un único borrador SOAP editable, versionado y trazable; no existe una acción principal independiente para generarlo. |
| MVP-12 | Actividad | Mostrar cambios clínicos y operativos con autor, momento y entidad afectada. |
| MVP-13 | Traspaso | Preparar y recibir un traspaso que transfiera responsabilidad sin duplicar tareas. |
| MVP-14 | Interconsulta en papel | Seguir la solicitud, entrega, respuesta, revisión y decisión como trabajo pendiente. |
| MVP-15 | Contingencia | Recuperar borradores y exportar una vista imprimible del censo y trabajo crítico. |
| MVP-16 | Evidencia desacoplada | Mantener la aplicación útil con la biblioteca apagada; en modo silencioso las sugerencias nunca modifican el plan. |

## Fuera de alcance de esta línea base

- Integración con ficha clínica, laboratorio, imagenología, farmacia o sistemas hospitalarios.
- Órdenes, prescripción, administración de medicamentos o ejecución de indicaciones.
- Firma clínica oficial, validación jerárquica o bandeja de supervisión.
- Diagnóstico autónomo, evolución autónoma o interpretación clínica automática de resultados.
- Mensajería institucional, envío electrónico de interconsultas o reemplazo del traspaso exigido por el centro.
- Pacientes pediátricos, obstétricos y otros módulos clínicos postergados.
- Uso de datos reales antes de resolver privacidad, seguridad, gobernanza y contexto operativo.
- Biblioteca de evidencia completa como condición de salida del núcleo de gestión.

## Actores y permisos

### Decisión confirmada

El acceso clínico inicial está limitado a médicos, internos y especialistas. No existe un permiso denominado “aprobar manejo” ni una jerarquía de aprobación dentro de la aplicación.

### Propuesta para congelar

Usar capacidades, no títulos, para autorizar acciones. Un mismo título puede recibir capacidades diferentes por centro en el futuro.

| Capacidad | Interno | Médico general/residente | Especialista | Administrador técnico |
|---|---:|---:|---:|---:|
| Ver episodios del equipo asignado | Sí | Sí | Sí | No por defecto |
| Crear/editar un episodio manual | Sí | Sí | Sí | No |
| Registrar evaluación y plan propios | Sí | Sí | Sí | No |
| Crear/actualizar/cerrar tareas | Sí | Sí | Sí | No |
| Asumir o transferir responsabilidad | Sí | Sí | Sí | No |
| Corregir contenido ajeno | Sí, con autoría y motivo | Sí, con autoría y motivo | Sí, con autoría y motivo | No |
| Configurar usuarios, equipos y acceso | No | No | No | Sí |
| Editar la biblioteca clínica | No en el MVP asistencial | No en el MVP asistencial | No en el MVP asistencial | No; proceso de comité separado |

Toda corrección conserva el valor anterior. La aplicación puede solicitar confirmación para evitar errores materiales, pero no la aprobación de otra persona.

## Arquitectura de información y navegación

### Propuesta para congelar

La navegación principal tendrá cinco destinos:

1. **Mi censo:** pacientes del ámbito activo, prioridad personal, riesgo operativo y acceso a acciones rápidas.
2. **Pendientes:** trabajo propio y del equipo, con vistas para críticos, vencidos, hoy, en espera y sin responsable.
3. **Actividad:** cambios relevantes agrupados por paciente y tiempo; la auditoría exhaustiva permanece accesible desde el detalle.
4. **Biblioteca:** contenido clínico versionado, claramente separado del plan humano y deshabilitable.
5. **Configuración:** sesión, equipo activo, preferencias de presentación y administración autorizada.

El espacio de cada episodio tendrá dos acciones principales:

1. **Evolucionar:** encuentro de hoy, examen, resultados, problemas, objetivos, plan humano y pendientes. Al confirmar o corregir el encuentro aparece al final el SOAP automático para revisión, edición, registro interno y copia.
2. **Modo visita:** vista de presentación completa, en vivo y sin botón de generación. Reúne identificación/tiempo, ingreso y trayectoria, último estado confirmado, curvas, imágenes, objetivos, plan humano y pendientes.

Actividad, ingreso, prioridad, continuidad, contingencia, biblioteca y ciclo del episodio permanecen en “Más opciones”. El bloque perioperatorio será visible u oculto según configuración futura. No se creará una pestaña de supervisión ni una entrada principal separada para SOAP.

No se creará una pestaña de supervisión.

## Flujos esenciales

### F-01 — Comenzar la jornada

1. Abrir el equipo o censo activo.
2. Ver pacientes nuevos, cambios relevantes, tareas críticas/vencidas y resultados pendientes de revisión.
3. Asignar una prioridad personal y un motivo.
4. Ordenar la ronda sin modificar la priorización de otros usuarios.
5. Abrir el primer episodio.

**Condición de salida:** el usuario sabe a quién verá primero y por qué.

### F-02 — Ingresar un paciente nuevo

1. Crear un episodio con los datos mínimos permitidos.
2. Mostrar todos los campos clínicos como `Sin registrar`, nunca con ejemplos guardados.
3. Completar identidad/contexto, motivo, anamnesis de ingreso, antecedentes, condición inicial, tratamientos, problemas y pendientes.
4. Guardar parcialmente y mostrar una lista de información faltante.
5. Crear las primeras tareas u objetivos mediante acciones explícitas.

**Condición de salida:** el episodio es utilizable y ningún dato proviene de otro paciente o de una inferencia.

### F-03 — Preparar la visita

1. Revisar identificación/tiempo, contexto, trayectoria, resultados y acción.
2. Comparar estado actual con ingreso, día previo y objetivos cuando existan datos confirmados.
3. Ver resultados nuevos distinguiendo `registrado`, `revisado` e `incorporado a una decisión`.
4. Identificar información ausente y trabajo pendiente.
5. Abrir Modo visita; la presentación completa incluye una síntesis breve y refleja inmediatamente el último dato confirmado.

**Condición de salida:** el usuario puede explicar quién es el paciente, cómo evolucionó, cómo está hoy, qué falta y qué sigue.

### F-04 — Evaluar y evolucionar

1. Crear o reabrir el encuentro del día.
2. Registrar información subjetiva, signos vitales, examen físico pertinente y eventos.
3. Revisar o ingresar resultados.
4. Actualizar problemas, un análisis general del paciente, objetivos y plan humano.
5. Crear tareas desde el plan sin duplicarlas.
6. Confirmar el encuentro; WardOS genera automáticamente un único SOAP con S y O desde datos confirmados, un bloque A general que puede integrar varios problemas y un P consolidado desde el plan humano.
7. Revisar y guardar las cuatro secciones antes de registrar internamente o copiar el texto.

**Condición de salida:** evaluación, plan, tareas y texto son coherentes y trazables.

### F-05 — Gestionar un resultado

1. Registrar o confirmar el resultado y su procedencia.
2. Verificar fecha, unidad, referencia de la fuente y comparabilidad.
3. Marcar que fue revisado por un usuario.
4. Registrar la interpretación humana si es clínicamente pertinente.
5. Crear o actualizar una tarea/decisión mediante acción explícita.

**Condición de salida:** puede distinguirse entre resultado disponible, revisado e incorporado al manejo.

### F-06 — Gestionar pendientes

1. Crear una tarea vinculada al episodio y, si corresponde, a un problema.
2. Definir un responsable único opcional, prioridad y fecha/hora límite; si falta responsable, mostrar exactamente `Sin asignación`.
3. Registrar dependencias sin cambiar automáticamente otras tareas.
4. Actualizar estado con trazabilidad. `Cerrar tarea` registra autor/fecha y una nota libre opcional, sin tipología de criterio.
5. Ofrecer deshacer inmediato y permitir reapertura a `Pendiente`; cancelar o marcar `No realizada` exige motivo.

**Condición de salida:** el trabajo abierto nunca se elimina físicamente, los estados terminales son explícitos y el cierre accidental puede revertirse.

### F-07 — Traspasar continuidad

1. Preparar riesgos, cambios, tareas críticas/vencidas/en espera y decisiones condicionadas.
2. Designar receptor para toda tarea crítica.
3. Presentar el traspaso y registrar recepción.
4. Resolver o asignar discrepancias.
5. Transferir responsabilidad sin crear copias de las tareas.

**Condición de salida:** no hay tareas críticas huérfanas y el receptor conoce el trabajo abierto.

### F-08 — Dar alta o trasladar

1. Reconciliar tareas abiertas, resultados pendientes, interconsultas y seguimientos.
2. Cancelar, transferir o mantener cada tarea con motivo explícito.
3. Registrar destino y momento del cambio de episodio.
4. Conservar el historial como solo lectura y permitir correcciones auditadas.

**Condición de salida:** cerrar el episodio no borra ni silencia trabajo sin una decisión explícita.

## Reglas transversales obligatorias

### Separación entre hechos, evaluación y sugerencias

- **Hecho registrado:** dato introducido o confirmado, con autor, tiempo y procedencia.
- **Evaluación humana:** interpretación, problema, objetivo o plan atribuido a su autor.
- **Sugerencia WardOS:** contenido informativo con fuente, versión, población, datos usados y ausentes.

Las tres capas deben ser visual y técnicamente distintas.

### Datos ausentes

- `Sin registrar`, `No evaluado`, `No aplica` y `Desconocido` son estados diferentes.
- Un campo vacío no se transforma en un hallazgo normal.
- El examen físico previo solo aparece como referencia y nunca se copia automáticamente como evaluación actual.
- Un texto pegado se conserva como borrador hasta que el usuario confirme los elementos extraídos.

### Laboratorio y tendencias

- Los valores siempre muestran fecha/hora, unidad y procedencia.
- Las curvas solo agrupan mediciones comparables.
- Los rangos o banderas de anormalidad se muestran únicamente si vienen de la fuente o de una configuración validada; WardOS no inventa un rango universal.
- `Aumentó`, `disminuyó` o `sin cambio relevante numérico` puede ser una descripción matemática; mejoría o empeoramiento exige evaluación humana.

### Autoría, cambios y concurrencia

- Todo cambio material registra autor, momento, versión anterior y nueva.
- La edición concurrente nunca sobrescribe silenciosamente.
- El usuario debe resolver conflictos campo a campo o conservar ambas entradas cuando representen evaluaciones distintas.
- La eliminación clínica es lógica y reversible según permisos.

### Fuente oficial y contingencia

- Cada espacio clínico recuerda que la ficha hospitalaria es la fuente oficial del MVP.
- `Copiado` no significa `registrado en ficha hospitalaria`.
- La exportación de contingencia muestra fecha de generación y posible desactualización.

## Criterio de terminación funcional

La línea base puede considerarse implementada cuando:

- MVP-01 a MVP-15 cumplen los criterios aplicables de [[Criterios de aceptación - Núcleo de gestión]].
- Los diez escenarios de esa nota y los escenarios adicionales de aislamiento y datos ausentes pasan con casos ficticios.
- El núcleo completa un ciclo diario y un traspaso sin activar sugerencias clínicas.
- Ninguna pantalla presenta información inventada, no confirmada o perteneciente a otro episodio.
- Existe recuperación probada de borradores, auditoría de cambios y manejo visible de conflictos.
- Un usuario clínico completa una simulación sin necesitar una explicación externa del modelo de estados.

MVP-16 se valida en modo silencioso y no es condición para probar el valor inicial del gestor.

## Estado implementado verificable

### Confirmado en el piloto 0.8.2

- MVP-01 a MVP-04: acceso individual, aislamiento, censo, ingreso vacío/progresivo y prioridad personal.
- MVP-06 y MVP-07: problemas, objetivos, plan humano, dependencias y pendientes simplificados.
- MVP-08: encuentro por período, borradores persistentes, examen actual sin herencia, componentes diarios y dispositivos.
- MVP-09: tres métodos de ingreso, confirmación, estados manuales, correcciones, historial y curvas por unidad exacta.
- MVP-12: actividad/auditoría técnica disponible; la presentación colaborativa completa corresponde a I5.
- MVP-14: interconsulta en papel implementada como tarea; no se envía desde WardOS.

MVP-01 a MVP-16 cuentan con un primer corte técnico sintético I0–I7. La versión 0.8.2 corrige el modelo de interacción: dos acciones principales, SOAP automático dentro de Evolucionar y Modo visita en vivo. La salida funcional completa sigue pendiente del piloto de ocho casos, la validación clínica/UX del fundador y la gobernanza de la biblioteca.

## Trazabilidad resumida

| Necesidad | Capacidades | Especificación fuente | Prueba principal |
|---|---|---|---|
| No olvidar pendientes | MVP-07, 12, 13, 15 | [[Clinical Task]], [[Centro de pendientes]] | cierre incompleto, tarea huérfana, traspaso |
| Preparar la visita | MVP-04, 05, 09, 10 | [[Preparación y visita clínica]], [[Modo visita]] | paciente nuevo, resultado no revisado |
| Reunir información dispersa | MVP-03, 05, 08, 09 | [[Resumen longitudinal del paciente]], [[Clinical Encounter]] | recorrido completo del episodio |
| Evolucionar con menos carga | MVP-08, 11 | [[Borrador de evolución asistida]], [[ADR-004 - Evolución asistida y exportación como texto base]] | cambio del plan, datos ausentes |
| Continuidad del equipo | MVP-07, 12, 13, 14 | [[Traspaso clínico y continuidad]], [[Interconsultas en papel]] | transferencia, interconsulta sin respuesta |
| Mantener el juicio clínico | todas | [[WardOS Constitution]], [[ADR-002 - Gestión primero]] | biblioteca apagada, sugerencia rechazada |

## Preguntas abiertas que bloquean decisiones posteriores, no esta especificación

1. ¿Qué títulos exactos y capacidades tendrá cada rol cuando el piloto deje de ser individual? La matriz anterior es una propuesta.
2. ¿Qué intervalo representa “hoy”: día calendario, últimas 24 horas o desde la última evaluación? Debe mostrarse explícitamente y ser configurable hasta validación.
3. ¿Qué cambios requieren aviso activo y cuáles solo actividad visible?
4. ¿Cuál será el alojamiento de la aplicación web y qué conectividad/recuperación exige el contexto objetivo? La exportación imprimible no equivale a modo sin conexión.
5. ¿La experiencia móvil posterior será una aplicación web instalable —PWA—, una aplicación nativa o ambas?
6. ¿Se permitirá algún uso futuro con datos reales? Durante I0 a I6 y el primer piloto la decisión confirmada es **no**.
7. ¿Cuál será el conjunto de patologías con recomendaciones silenciosas del primer piloto? Esta decisión no bloquea el gestor.

## Notas relacionadas

- Modelo implementable: [[Modelo de datos y estados del MVP]].
- Secuencia de construcción: [[Plan de implementación técnica del MVP]].
- Priorización de capacidades: [[Backlog del MVP de gestión]].
- Métricas: [[Métricas del MVP de gestión]].

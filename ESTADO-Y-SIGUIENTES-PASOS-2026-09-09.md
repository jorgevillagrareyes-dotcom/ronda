# WardOS — estado y siguientes pasos

Fecha: 9 de septiembre de 2026. Base de código revisada: `39bc4a3`, versión `0.9.0`.

## 1. Conclusión

WardOS ya es una aplicación funcional de simulación, no solo una idea o maqueta. El núcleo de gestión está construido y las sesiones A, B y C tienen implementación, pruebas y reportes. La siguiente prioridad es consolidar la experiencia y su confiabilidad, no iniciar otra expansión clínica amplia.

Las **130 pruebas existentes pasaron hoy**, en **73,085 segundos**. Esto demuestra que los escenarios cubiertos funcionan; no equivale a ausencia de errores, cobertura completa del navegador ni validación clínica. La revisión adicional reprodujo un fallo de confirmación de tratamientos que no detecta esa suite.

Solo pacientes ficticios. No hay autorización para datos reales ni uso asistencial.

## 2. Alcance y límites de esta revisión

- Inventario transversal de la bóveda: **147 archivos Markdown fuera de `application`**, incluidos documentos históricos, reportes, protocolos y fichas.
- Contraste de Constitución, Fase 1, ADR, backlog, criterios de aceptación, ruta de producto, handoff adaptativo, registros de Ronda 1 y reportes A/B/C.
- Inspección de arquitectura, documentación técnica, esquema versionado, pruebas y código de los flujos centrales, con mayor profundidad en tratamiento, conservación de formularios, SOAP e impresión.
- Ejecución completa de la suite de pruebas y diagnósticos adicionales en entornos temporales con datos sintéticos.
- Revisión del Design Lab y comprobación en navegador de censo, ficha y pestañas clínicas.

**No se presenta como lectura exhaustiva línea por línea de todos los archivos**, auditoría de seguridad independiente ni revisión científica actualizada de cada ficha. El inventario es completo para las notas Markdown de la bóveda; la revisión de contenido/código es transversal y dirigida por riesgos. No se consultaron bases científicas en esta sesión y no se validó la vigencia de recomendaciones clínicas.

No se modificaron el código funcional, las notas previas ni las bases del piloto. Este informe es un documento nuevo. Los diagnósticos de dominio usaron bases temporales que sus propios fixtures eliminaron al terminar.

## 3. Qué existe realmente

| Área | Estado observado | Qué falta para aceptarla como terminada |
|---|---|---|
| Fundamentos | Gestión primero; piloto individual; datos ficticios; sin firma ni supervisión obligatoria | Consolidar documentos históricos y distinguir decisiones de implementación de aceptación del producto |
| Censo e ingreso | Paciente vacío, ingreso progresivo, alergias, prioridad, edición e historial | Pruebas repetibles de interrupciones y navegación; aceptación de densidad y tiempos |
| Evolución diaria | Captura clínica, signos vitales, examen dirigido, dispositivos y versiones | Verificar conservación de todos los formularios y errores de red/sesión |
| Laboratorio | Registro individual, paneles, texto pegado, unidades configurables, curvas | Probar todos los recorridos mediante clics; casos ambiguos, correcciones y teclado móvil |
| SOAP y visita | Composición desde datos registrados, protección de edición humana, copia, historial y resumen | Coherencia temporal, trazabilidad completa de fuentes nuevas y aceptación humana breve |
| Pendientes y continuidad | Tareas, responsables, prioridades, cierre/reapertura, interconsultas en papel y traspasos | Medir omisiones y claridad durante una jornada simulada; no confundir base técnica con colaboración desplegada |
| Perioperatorio — B | Módulo longitudinal, varios procedimientos, preparación/operación, historial y resumen | Aceptación de campos y visibilidad; pruebas de interacción persistentes |
| Tratamiento — C | Categorías, conciliación, suspensión/reanudación, condicionales y advertencia de duplicados | Corregir hallazgos y endurecer transiciones/guardado antes de dar por estable la experiencia |
| Impresión | Existe una hoja de contingencia previa | Actualizarla: no equivale al Modo visita actual ni incorpora integralmente tratamiento/perioperatorio |
| Diseño adaptativo | Piloto responsivo y laboratorio visual independiente | Validación en teléfono físico, teclado, zoom, accesibilidad y uso longitudinal |
| Evidencia | Inventario, motor desacoplado y una entrada de aplicación | Completar fichas, revisión científica y comité; no activar como biblioteca validada |
| Operación | Servidor local, SQLite, scripts y pruebas de respaldo históricas | Inicio predecible, base/puerto inequívocos, recuperación actualizada y distribución del piloto |

### Biblioteca: cobertura temática no es madurez clínica

Hay **44 archivos llamados ficha clínica** dentro de los módulos; el conjunto incluye al menos un índice de navegación. **31 tienen menos de 300 palabras**, según conteo mecánico por espacios. Ese umbral no califica calidad clínica, pero impide tratar la colección como 44 fichas completas y homogéneas.

El manifiesto local declara 44 archivos, 10 elegibles por metadatos y una entrada asociada a la aplicación. **Elegible por metadatos no significa aprobada por comité.** Los documentos describen contenido en borrador o propuesto. No encontré evidencia de aprobación independiente de toda la biblioteca.

## 4. Nivel de avance

### Piloto individual con pacientes ficticios

**Estimación de planificación: alrededor de 75%, con un rango orientativo de 70–80%.** Las capacidades principales existen; falta consolidar confiabilidad de interfaz, salida impresa, operación reproducible y aceptación de uso. No es un porcentaje de cobertura de código ni una medición de eficacia clínica.

### Visión completa del proyecto

**Alrededor de 50%, si se conserva el marco histórico que incluye biblioteca, gobernanza y operación futura.** La ruta de agosto ponderaba biblioteca auditada con 25%, software con 20% y el resto entre producto, arquitectura, UX, seguridad, validación y operación.

Una actualización orientativa de ese mismo marco sería:

| Área histórica | Peso | Madurez estimada actual |
|---|---:|---:|
| Fundamentos | 10% | 90% |
| Biblioteca clínica auditada | 25% | 20% |
| Modelo y arquitectura | 10% | 80% |
| UX y prototipos validados | 10% | 65% |
| Implementación | 20% | 80% |
| Seguridad y gobernanza para uso futuro | 10% | 10% |
| Validación técnica y clínica | 10% | 50% |
| Despliegue, soporte y operación | 5% | 10% |

El cálculo orientativo da 51%, que se comunica redondeado como **aproximadamente 50%**, no como precisión estadística. Los valores por área son juicios de planificación respaldados por las brechas anteriores, no resultados de una escala validada. Este denominador es más amplio que el piloto y no debe usarse para bloquear el gestor esperando la biblioteca.

**Preparación para pacientes reales: puerta no superada.** No conviene describirla como un porcentaje: requiere decisiones y validaciones independientes que esta sesión no realizó.

## 5. Hallazgos que cambian la prioridad

### H1 — La confirmación de posible duplicado puede usar datos anteriores

**Reproducido con el código real de la función en una prueba aislada de JavaScript.**

Recorrido: registrar tratamiento → aparece advertencia → cambiar la dosis en el formulario → pulsar «Registrar de todas formas». La confirmación reutiliza el objeto enviado inicialmente, no vuelve a recoger los valores actuales. El diagnóstico obtuvo `visibleEditedDose: dose-2` y `submittedOnConfirmation: dose-1`.

Fuente: `application/wardos-pilot/public/app.js`, función `saveTreatmentWithDuplicateCheck`.

Propuesta: invalidar la confirmación cuando cambia el formulario, reconstruir y validar los valores al confirmar, y bloquear doble envío. Debe incluir regresión de navegador y de función. No se corrigió durante esta revisión.

### H2 — Reactivar tratamiento conserva una fecha de término

**Reproducido en una base temporal.** Después de completar un tratamiento con fecha de término y volver a `ACTIVE`, el resultado conserva `ended_at`. Esto deja un tratamiento activo con fecha de finalización previa.

Fuente: `src/wardos/composition.py`, `update_hospital_treatment`.

Propuesta: definir explícitamente si la reactivación es corrección o nuevo intervalo y mantener coherentes fechas/estados. No borrar silenciosamente la historia.

Otro diagnóstico comprobó que una corrección conjunta de inicio/término incompatibles es detenida por SQLite. No hubo persistencia inválida; la validación de dominio usa el inicio anterior y termina ofreciendo un conflicto genérico en lugar de explicar la fecha incompatible.

### H3 — Formularios vulnerables a reconstrucción de la ficha

**Riesgo identificado por inspección; no reproducido de extremo a extremo en el navegador del piloto en esta sesión.**

`refreshEpisode` vuelve a cargar los módulos y `renderEpisode` sustituye el contenido de la ficha. La protección especial del SOAP no demuestra conservación equivalente de todos los formularios, como tratamiento/conciliación. Deben probarse cambios sin guardar mientras se registra otro bloque, se cambia de paciente o expira la sesión.

No se afirma que datos ya guardados se hayan perdido. El riesgo se refiere a contenido todavía no persistido.

### H4 — La hoja de ronda quedó atrás del modelo actual

**Verificado en la plantilla de `src/wardos/contingency.py`.** Mantiene presentación breve y estructura antigua; no renderiza tratamiento hospitalario refinado ni bloque perioperatorio, y el apartado de acción muestra pendientes/objetivos pero no desarrolla el plan profesional actual. No debe venderse como equivalente impreso de la visita vigente.

### H5 — Trazabilidad de suspensión en SOAP por completar

**Verificado por inspección.** El texto puede incorporar fecha y motivo de suspensión, pero la instantánea de fuentes del SOAP agrega solo la fila base del tratamiento, no la suspensión consultada. El historial del tratamiento sí conserva información adicional: no es ausencia total de auditoría, sino una instantánea del SOAP que no es autosuficiente para esa frase.

### H6 — Fuente de verdad documental fragmentada

- El índice principal muestra versión 0.0.1; la aplicación es 0.9.0.
- El backlog conserva 113 pruebas; hoy pasan 130.
- Registros de piloto mantienen como pendientes capacidades ya añadidas por A/B/C.
- El handoff visual conserva pasos previos a implementaciones posteriores.
- Algunas decisiones se llaman «confirmadas por implementación». La Constitución advierte que implementar algo no equivale por sí solo a validarlo como decisión del producto.

Conviene crear un único estado vigente y marcar el resto como antecedentes, conservándolos.

## 6. Siguientes pasos propuestos, en orden

| Paso | Entrega concreta | Criterio para terminar |
|---|---|---|
| 1. Consolidar estado | Mapa vigente de funciones, decisiones y brechas; un inicio/base de piloto inequívocos | Otro desarrollador puede abrir la versión correcta y distinguir prototipo de piloto sin reconstruir conversaciones |
| 2. Estabilizar guardado y tratamiento | Corregir H1/H2; resolver conservación de formularios; completar trazabilidad H5 | Regresiones reproducibles, datos visibles iguales a guardados y ninguna reescritura silenciosa |
| 3. Automatizar navegador | Recorrido paciente → ingreso → prioridad → evolución → laboratorio → tratamiento → pendientes → visita, en escritorio y tamaño móvil | Clics ejecutables desde repositorio, pruebas de sesión/red/conflicto/doble envío y separación entre pacientes |
| 4. Actualizar impresión | Hoja derivada de las mismas fuentes que visita, con tratamiento/estado, perioperatorio, plan, pendientes y fecha | Comparación pantalla–papel, contenidos completos y páginas sin cortes ilegibles |
| 5. Aceptación breve | Dos casos ficticios, uno urgente y uno electivo, con continuidad de varios días | Tú evalúas claridad, utilidad y esfuerzo; el agente realiza las comprobaciones técnicas repetitivas |
| 6. Empaquetar piloto | Inicio sencillo, diagnóstico, guía breve y respaldo/restauración actualizados | Una nueva sesión de prueba arranca y se recupera sin asistencia técnica extensa |

Los pasos 2 y 3 deben ejecutarse intercalados: cada corrección sale con su prueba, no se acumulan arreglos sin verificación. No hace falta terminar Figma ni toda la biblioteca para avanzar.

Posteriormente, en frentes separados: biblioteca científica con revisión independiente, colaboración, acceso desde teléfono físico y decisiones de alojamiento. Cualquier uso con datos reales requiere una autorización y evaluación propias; no forma parte del cierre del piloto ficticio.

## 7. Modelo interactivo disponible

### Design Lab — exploración visual

Ubicación: `📁 99. Lab/WardOS Design Lab/`.

Se inició el servidor local y se abrió **http://127.0.0.1:8044/**. Sus 20 verificaciones estáticas pasaron. En navegador se comprobaron censo → ficha → Evolucionar/Visita.

Sirve para explorar jerarquía, navegación, desplegables, formato compacto y creación de una ficha visual vacía. **No guarda anotaciones de forma persistente, no representa todas las funciones recientes y algunos controles son solo demostrativos.** El rótulo «Guardado automático» del diseño no debe interpretarse como garantía de persistencia. No se verificó en esta sesión cada control ni se creó un prototipo nuevo.

### Piloto 0.9.0 — prueba del trabajo completo

Ubicación: `application/wardos-pilot/`.

Es la opción apropiada para probar guardado, versiones, SOAP, tratamiento, pendientes y perioperatorio. Al comprobarlo, **8046 no estaba escuchando**. No se inició ni se cambió su base en esta revisión.

Además, el arranque por defecto del código utiliza **8042**, mientras sesiones previas usaron **8046** con una base de pruebas específica. Esa diferencia debe quedar resuelta en el primer paso para evitar abrir un censo distinto y confundirlo con pérdida de datos.

**Recomendación:** evolucionar el piloto existente con una base de demostración separada, no construir otra maqueta desconectada. El Design Lab puede seguir siendo un espacio para ensayar cambios de diseño, no una segunda implementación funcional.

## 8. Decisiones y preguntas

### Confirmadas por el proyecto

Gestión primero; cirugía adulta inicial; uso individual en esta fase; casos ficticios; ingreso vacío; autoría/versiones; plan del profesional separado de sugerencias; SOAP sin inventar hallazgos; no firma/supervisión obligatoria; independencia del sistema hospitalario.

### Propuestas de esta revisión

Priorizar consolidación, guardado y automatización de navegador; actualizar después la impresión; limitar tu participación a aceptación de valor clínico y usabilidad; utilizar el piloto como modelo interactivo principal.

### Abiertas, no resueltas por implementación

- Semántica de reactivar o finalizar definitivamente un tratamiento suspendido. No debería exigirse registrar una reanudación ficticia solo para poder cerrarlo.
- Qué detalles perioperatorios deben estar visibles según paciente/contexto, y aceptación de las elecciones realizadas en B.
- Dispositivo y mecanismo autorizado para pruebas en teléfono físico; reducir una ventana no prueba el teclado y comportamiento de un teléfono real.
- Criterios de éxito operativos del piloto y revisión clínica independiente de la biblioteca.

Estas preguntas no impiden corregir pérdidas de valores, añadir pruebas o ordenar el estado documental.

## 9. Evidencia reproducible y fuentes locales principales

- Suite actual: desde `application/wardos-pilot`, ejecutar `python -m unittest discover -s tests -q` con Python 3.12. Resultado de esta revisión: 130 aprobadas, cero fallidas.
- Design Lab: ejecutar `node verify.mjs`. Resultado: 20 comprobaciones estáticas aprobadas.
- Diagnósticos adicionales: confirmación de duplicado con función real aislada en JavaScript; ciclo completar/reactivar con fixture temporal de tratamiento; rechazo SQLite de fechas incompatibles. No se incorporaron como tests permanentes en esta sesión.
- `SESION-A-2026-08-28-REPORTE.md`, `SESION-B-2026-08-28-REPORTE.md`, `SESION-C-2026-08-28-REPORTE.md`.
- `📁 01. Vision/Ruta hacia una aplicación utilizable.md.md` para la ponderación histórica.
- `📁 09. Roadmap/Backlog del MVP de gestión.md.md` y `Criterios de aceptación - Núcleo de gestión.md.md`.
- `application/wardos-pilot/docs/ARCHITECTURE.md`, `TESTING.md`, `SECURITY.md`, `TREATMENT_REFINEMENT.md`.
- `application/wardos-pilot/evidence/library-intake-manifest.json` y fichas locales.

Este informe registra el corte de revisión; no reemplaza la Constitución, los ADR ni los antecedentes del piloto.

# Estrategia de pruebas de WardOS 0.9.0

## 1. Objetivo

Demostrar que identidad, ciclo del episodio, gestión, clínica diaria, composición, continuidad, contingencia y evidencia silenciosa fallan de forma segura. Los defectos más peligrosos —cruce de pacientes, datos inventados, herencia, escritura no autorizada, sobrescritura, pérdida de pendientes, creación prematura de resultados y automatización clínica no solicitada— deben detectarse antes de cualquier piloto ampliado.

## 2. Capas

### Pruebas de seguridad pura

- contraseña correcta e incorrecta;
- rechazo de contraseña corta;
- token almacenado como digest;
- comparación constante en funciones sensibles.

### Pruebas de repositorio

- usuario A ve equipo A;
- usuario B no ve episodio A;
- acceso directo por ID desde B retorna ausencia;
- paciente nuevo obtiene IDs propios;
- campos no entregados permanecen `NULL`;
- creación y auditoría comparten transacción;
- caso sin confirmación ficticia se rechaza.
- episodio nuevo queda en `DRAFT` y sin vía clínica por defecto;
- ingreso progresivo conserva estados explícitos de ausencia;
- actualización con versión vigente crea revisión y auditoría;
- versión obsoleta produce conflicto y no modifica el agregado;
- transición inválida no cambia estado ni historial;
- alta/traslado conserva trabajo abierto e historial;
- usuario de otro equipo no corrige ni consulta historial;
- filtros nunca amplían el ámbito;
- prioridad personal rechaza una versión obsoleta.
- problemas, objetivos y plan conservan versiones y auditoría;
- tareas admiten un único responsable, cierre explícito con nota opcional y reapertura lógica;
- tareas cerradas pueden reabrirse lógicamente sin eliminación física;
- dependencias rechazan cruce de episodio, autorreferencia y ciclos;
- completar una tarea nunca completa sus dependientes;
- interconsultas siguen el flujo físico en papel y no inventan recepción/respuesta;
- reconciliación itemizada se valida antes de mutar el episodio;
- sugerencias requieren acción humana explícita para originar una tarea.
- encuentro nuevo no contiene componentes ni examen físico heredado;
- borrador de encuentro persiste en el servidor y una versión obsoleta no sobrescribe;
- confirmar y corregir conserva todas las versiones;
- dispositivos retirados permanecen en historial;
- panel y texto pegado no crean resultados antes de confirmación explícita;
- líneas no reconocidas se muestran como tales y no se adivinan;
- curvas separan unidades incompatibles y calculan deltas correctos;
- evaluación clínica automática permanece nula;
- encuentros, catálogos por equipo y laboratorios no cruzan equipos.

### Pruebas de migración

- aplicación ordenada de `001` a `009` sobre una base vacía;
- retrocarga de revisión inicial para episodios existentes;
- reversión I1 en una base temporal exclusivamente ficticia;
- reaplicación posterior sin pérdida de la estructura I0;
- `PRAGMA integrity_check` después de migrar.
- reversión y reaplicación I2 sobre base temporal exclusivamente sintética.
- reversión y reaplicación de la simplificación I2.1 y de I3 sobre bases temporales exclusivamente sintéticas.

### Integración HTTP

- salud pública sin datos de pacientes;
- login, cookie y CSRF;
- creación autenticada;
- mutación sin CSRF rechazada;
- API con `no-store` y request ID;
- sesión expirada o revocada rechazada.
- edición, activación e historial de extremo a extremo;
- filtros del censo por API;
- conflicto HTTP 409 sin sobrescritura;
- ausencia de capacidad requerida produce HTTP 403.
- agregado de gestión y centro de pendientes de extremo a extremo;
- capacidades I2 independientes y aislamiento entre equipos;
- mutaciones I2 sin CSRF rechazadas.
- flujo I3 de encuentro vacío, guardado, confirmación, corrección e historial;
- tres métodos de laboratorio con confirmación explícita y borradores persistentes;
- historial de correcciones y transiciones de laboratorio;
- capacidad I3 e aislamiento por equipo.
- recorrido clínico completo desde un paciente vacío hasta Modo visita, incluido cierre de sesión y reapertura;
- guardado y confirmación atómicos del encuentro en una sola acción;
- ingreso guardado y activación operativa del episodio en una sola transacción;
- pendiente creado directamente en estado operativo, sin borrador intermedio invisible;
- recomposición del SOAP no editado cuando cambian fuentes confirmadas posteriores;
- protección del SOAP desde la primera edición del profesional, sin sobreescritura automática.

### Interfaz manual

- login en 1280×800 y 390×844;
- censo vacío y con varios casos;
- formulario siempre vacío al abrir y reabrir;
- errores legibles y foco correcto;
- creación urgente y electiva;
- prioridad alta/crítica exige motivo;
- actividad se actualiza;
- todos los botones visibles producen una acción;
- navegación por teclado;
- `prefers-reduced-motion` respetado.

## 3. Matriz de riesgos

| ID | Riesgo | Prueba | Resultado exigido |
|---|---|---|---|
| I0-T01 | Herencia entre pacientes | Crear A completo y luego B mínimo | B conserva `NULL` en campos omitidos. |
| I0-T02 | Cruce de equipo | Consultar ID de A como usuario B | No encontrado, sin confirmar existencia. |
| I0-T03 | Escritura CSRF | POST autenticado sin token | HTTP 403, sin filas nuevas. |
| I0-T04 | Caso real | `fictionalConfirmed=false` | HTTP 400 y rollback. |
| I0-T05 | Cierre parcial | Forzar error después del paciente | Paciente, episodio y auditoría se revierten juntos. |
| I0-T06 | Credencial equivocada | Correo inexistente/clave errónea | Mismo mensaje y sin sesión. |
| I0-T07 | Cache clínico | Consultar API y service worker | API `no-store`; service worker la ignora. |
| I0-T08 | Prioridad sin motivo | Alta/crítica y motivo vacío | Rechazo; prioridad anterior intacta. |
| I0-T09 | Fecha futura | Crear episodio con mañana | Rechazo y sin escritura. |
| I0-T10 | Restauración falsa | Copiar respaldo sin abrir | No aceptado; ejecutar integridad y flujo mínimo. |
| I1-T01 | Estado inicial incorrecto | Crear episodio mínimo | Queda `DRAFT`, nunca activo por defecto. |
| I1-T02 | Sobrescritura silenciosa | Enviar dos cambios con la misma versión | El segundo recibe 409 y el primero permanece. |
| I1-T03 | Transición inválida | Intentar `DRAFT → DISCHARGED` | Rechazo y ausencia de evento de transición. |
| I1-T04 | Historial cruzado | Consultar historial A como equipo B | No encontrado, sin confirmar existencia. |
| I1-T05 | Ausencia inventada | Guardar `UNKNOWN`/`NOT_EVALUATED` | Se conserva el estado; no aparece un hallazgo normal. |
| I1-T06 | Cierre destructivo | Trasladar con trabajo abierto | Exige reconciliación y conserva los registros. |
| I1-T07 | Filtro inseguro | Filtrar por texto de otro equipo | Nunca entrega resultados fuera del ámbito. |
| I1-T08 | Prioridad concurrente | Actualizar con versión obsoleta | HTTP 409; prioridad vigente intacta. |
| I2-T01 | Problema sobrescrito | Corregir con versión obsoleta | HTTP 409; revisión vigente intacta. |
| I2-T02 | Cierre perdido | Cerrar tarea sin nota | `COMPLETED` con autor/hora y nota nula; historial conservado. |
| I2-T03 | Cierre accidental | Cerrar y pulsar deshacer | Regresa lógicamente a `PENDING`; ambas transiciones permanecen. |
| I2-T04 | Automatización silenciosa | Crear desde sugerencia sin acción humana explícita | Rechazo; no se crea tarea. |
| I2-T05 | Duplicación desde plan | Crear misma tarea desde el mismo plan/título | Rechazo del duplicado. |
| I2-T06 | Dependencia cíclica | A depende de B y B de A | Rechazo y grafo original intacto. |
| I2-T07 | Cierre en cascada | Completar prerequisito | Dependiente no cambia de estado. |
| I2-T08 | Interconsulta inventada | Usar transición genérica o saltar recepción | Rechazo; flujo físico intacto. |
| I2-T09 | Reconciliación incompleta | Trasladar sin decisión para cada tarea | Rollback de episodio y tareas. |
| I2-T10 | Cancelación destructiva | Cancelar tarea durante transición | Registro/revisiones permanecen consultables. |
| I2-T11 | Cruce de equipo I2 | Consultar o mutar gestión ajena | No encontrado, sin confirmar existencia. |
| I2-T12 | Capacidad excesiva | Usuario con problema pero sin tarea intenta tarea | HTTP 403; sin mutación. |
| I3-T01 | Examen heredado | Crear encuentro después de uno confirmado | Campos actuales vacíos; examen previo solo en referencia separada. |
| I3-T02 | Borrador perdido | Guardar encuentro/panel y recargar | Contenido reaparece desde servidor con la misma versión. |
| I3-T03 | Corrección destructiva | Corregir encuentro confirmado o laboratorio | Nueva versión; instantánea anterior consultable. |
| I3-T04 | Unidad incompatible | Registrar mismo analito en mg/L y mg/dL | Dos series; ningún delta cruza unidades. |
| I3-T05 | Interpretación automática | Consultar curva con ascenso o descenso | Dirección aritmética disponible; evaluación clínica automática nula. |
| I3-T06 | Resultado prematuro | Pegar texto o llenar panel sin confirmar | Cero resultados nuevos. |
| I3-T07 | Adivinación de texto | Incluir línea ambigua | Línea marcada no reconocida; no se crea analito ni valor. |
| I3-T08 | Cruce clínico | Consultar o mutar encuentro/lab de otro equipo | No encontrado, sin confirmar existencia. |

## 4. Ejecución automatizada

```text
python -m compileall -q src scripts tests
python -m unittest discover -s tests -v
```

Cada prueba crea su propia base temporal. Ninguna debe depender de `data/wardos.sqlite3`.

Para repetir únicamente el recorrido completo automatizado de la Sesión A:

```text
python -m unittest tests.test_complete_clinical_flow -v
```

El caso utiliza exclusivamente datos ficticios y comprueba, en este orden: paciente vacío, ingreso, activación, prioridad, evolución, SOAP, laboratorio, tratamiento, imagen, problema, plan, pendiente y visita. Después cierra la sesión, vuelve a entrar, verifica persistencia e historial, y crea un segundo paciente vacío para detectar cualquier herencia cruzada.

La ejecución final debe registrar el total exacto informado por `unittest`; el número es evidencia de una ejecución concreta, no un umbral permanente. Toda capacidad nueva debe añadir sus casos de riesgo.

Resultado de cierre de la Sesión A (2026-08-28): **114 pruebas aprobadas, 1 agregada y 0 fallidas**, en 57,753 segundos. La sintaxis del cliente también fue validada con Node antes de ejecutar la suite.

## 5. Guion visual de escritorio

1. Abrir en 1280×800.
2. Verificar que login tenga contraste y no desborde.
3. Iniciar sesión y confirmar sidebar, cabecera y banner.
4. Con censo vacío, confirmar un único llamado principal.
5. Abrir ingreso y revisar etiquetas, tabulación y cierre.
6. Crear caso con campos mínimos.
7. Abrir espacio del paciente y confirmar estados de ausencia explícitos.
8. Completar parcialmente el ingreso, guardar y verificar aumento de versión.
9. Activar el episodio, revisar historial y comprobar que una transición inválida no esté disponible.
10. Cambiar prioridad y revisar tarjeta.
11. Filtrar el censo y limpiar filtros.
12. Abrir actividad y cerrar sesión.
13. Crear un encuentro con período explícito y comprobar que todos sus campos empiezan vacíos.
14. Guardar un borrador parcial, recargar y confirmarlo; corregirlo y abrir el historial.
15. Registrar un dispositivo y su observación diaria, incluido débito cuando corresponda.
16. Probar ingreso individual, panel persistente y texto pegado; comprobar que nada se crea antes de confirmar.
17. Registrar dos valores comparables y revisar la curva, delta y leyenda de ausencia de interpretación automática.

## 6. Guion visual móvil

1. Usar viewport 390×844 y luego 360×740.
2. Verificar que no exista desplazamiento horizontal.
3. Confirmar botón de paciente accesible con pulgar.
4. Abrir diálogo: debe ocupar la pantalla y respetar safe areas.
5. Abrir teclado en alias, número y textarea.
6. Confirmar que pie del formulario sea visible y desplazable.
7. Crear, abrir paciente, editar ingreso y cambiar prioridad.
8. Abrir historial y ejecutar una transición permitida.
9. Navegar con la barra inferior.
10. Girar a horizontal y repetir.
11. Activar `Modo visita`, abrir un paciente y recorrer encuentro y laboratorio sin desplazamiento horizontal de la página; la tabla puede desplazarse dentro de su contenedor.

## 7. Guion manual de conflicto y conservación

1. Abrir el mismo episodio en dos pestañas autenticadas.
2. Guardar una corrección en la pestaña A.
3. Intentar guardar desde B sin recargar.
4. Confirmar mensaje de conflicto, recarga de la versión vigente y ausencia de sobrescritura.
5. Crear al menos dos tareas abiertas ficticias.
6. Intentar alta o traslado sin reconciliación: debe rechazarse.
7. Repetir con decisión individual para cada tarea; comprobar que el trabajo, la reconciliación y el historial siguen consultables.

## 8. Evidencia de prueba

Registrar para cada ejecución:

- versión o commit;
- sistema operativo y Python;
- navegador y viewport;
- fecha/hora;
- comandos ejecutados;
- pruebas pasadas/fallidas;
- capturas sin datos reales;
- defectos con request ID;
- responsable y decisión.

## 9. Compuerta I4

La suite agrega pruebas de migración reversible, aislamiento por equipo, conflicto optimista, cursos antimicrobianos, imágenes y evoluciones. Debe demostrar que:

- un inicio antimicrobiano ausente se presenta como `Sin registrar`, nunca como cero;
- un encuentro sin confirmar no puede alimentar el compositor;
- un laboratorio solo `AVAILABLE` no aparece en Objetivo;
- cada frase generada tiene una o más referencias versionadas;
- los vacíos producen advertencias y el examen físico previo nunca se copia;
- la edición de un borrador persiste y una corrección conserva versión previa;
- copiar deja `officialRegistration: false` y no afirma documentación institucional;
- la interfaz expone formatos, trazabilidad y separación explícita de sugerencias.

Resultado de cierre I4: **59 pruebas automáticas aprobadas**. La revisión visual real de escritorio/móvil continúa pendiente porque el controlador de navegador de esta sesión no pudo iniciarse; no se sustituyó por automatización no autorizada.

## 10. Compuerta I5

- Una marca de revisión deja vacía la actividad ya vista, pero no oculta un evento posterior aunque comparta el mismo segundo.
- Una versión obsoleta se rechaza sin sobrescritura; por HTTP informa acción, actor y fecha del último cambio conocido.
- El traspaso conserva responsable anterior/nuevo, momento, resumen y pendientes abiertos.
- Problemas, encuentros y laboratorios no cambian durante el traspaso.
- El cliente avisa que la vista puede estar desactualizada antes de editar.

Resultado de cierre I5: **65 pruebas automáticas aprobadas**.

## 11. Compuerta I6

- 71 pruebas automáticas aprobadas.
- Jornada simulada: dos pacientes distintos, urgente/electivo, dos días de encuentros, laboratorios, SOAP, cierre de tareas, alta y traslado; sin herencia cruzada.
- Respaldo/restauración: PASS con corrupción detectada, integridad restaurada e inventario/hash idénticos.
- Rendimiento: 30 pacientes, 90 encuentros y 90 laboratorios; censo 0,0010 s, resumen individual 0,0030 s e impresión completa 0,0187 s en el runtime local.
- Contraste: todas las parejas evaluadas superan 4,5:1 para texto y 3:1 para foco; el mínimo observado en texto claro fue 5,06:1.
- Revisión visual con navegador real continúa pendiente por la indisponibilidad ya documentada del controlador de navegador.

## 12. Compuerta I7

- La biblioteca está desactivada por defecto y, en ese estado, los agregados I1–I6 continúan cargando sin cambios.
- La migración `009_i7_silent_evidence.sql` es reversible en una base sintética temporal, no contiene contenido de pacientes y reaplica con integridad `ok`.
- La ficha inicial conserva versión `0.3`, revisión `2026-08-09`, estado `DRAFT` y hash de contenido de 64 caracteres.
- El manifiesto de ingreso contiene las 43 fichas descubiertas con rutas únicas y hash; únicamente las que tienen versión, fecha y estado explícitos pueden marcarse elegibles. En este corte hay una elegible y activa.
- Una evaluación con problema activo pero sin encuentro confirmado o plan humano devuelve `WITHHELD_MISSING_DATA`, enumera esas ausencias y almacena `recommendation_snapshot = NULL`.
- Una evaluación con datos esenciales completos muestra fuentes usadas y ausencias opcionales, pero los conteos de `human_plan_entries` y `clinical_tasks` permanecen idénticos antes/después.
- El flujo HTTP verifica lectura, configuración versionada, evaluación desactivada y retención por datos esenciales ausentes.
- La interfaz tiene un panel visual separado para biblioteca, resultado retenido, recomendación, datos usados/ausentes y metadatos de comité.
- Compilación Python y sintaxis JavaScript aprobadas.
- Contraste claro/oscuro aprobado nuevamente: mínimo de texto 5,06:1; foco mínimo 7,95:1.

## 13. Compuerta de simplificación del espacio del paciente — versión 0.8.1

- El resumen clínico de cinco bloques permanece visible al abrir un paciente.
- La navegación diaria se concentra en tres acciones primarias: `Evolucionar y registrar datos`, `Pendientes y plan` y `Preparar SOAP`.
- Las capacidades secundarias se conservan dentro de cuatro secciones desplegables, cerradas por defecto: evolución/resultados, pendientes/plan, SOAP y más opciones.
- La sección elegida permanece abierta mientras se actualiza el mismo paciente; al cambiar de paciente se restablece el estado cerrado.
- La prueba estática comprueba las tres acciones, los cuatro grupos, el estado inicial cerrado y los estilos responsivos.

Resultado final anterior I0–I7 del 2026-08-10: **79 pruebas automáticas aprobadas en 40,024 s**, sin fallos.

La revisión visual real de escritorio y móvil continúa pendiente porque el controlador de navegador de la sesión no pudo iniciarse. No se sustituyó por una herramienta no autorizada; la validación estática, HTTP, responsiva y de contraste sí quedó automatizada.

## 14. Compuerta 0.9.0 — ingreso clínico y hallazgos de Ronda 1

- Migración reversible del ingreso completo; ningún campo contiene valores de paciente por defecto.
- Prueba de estabilidad por episodio, historial de revisiones y ausencia de herencia hacia un episodio nuevo.
- Validación técnica amplia de signos vitales, sin convertir rangos en decisiones clínicas ni inventar normalidad.
- Regresión específica que mantiene una sección compuesta como faltante cuando todos sus campos están vacíos.
- Borrador de estudio recuperable después de cerrar y reabrir; Enter no confirma ni descarta accidentalmente.
- Confirmación que limpia el borrador, corrección versionada e historial legible del resultado previo y actual.
- Prioridad alta/media/baja sin motivo, auditada y ordenada de forma determinista en censo.
- Contratos HTTP y pruebas estáticas para los tres flujos, además de regresión completa del producto.
- Revisión real en navegador de escritorio y viewport móvil de 390 × 844 px: ingreso, visita, historial, recuperación/edición de estudio y prioridad desde censo y paciente sin errores de consola ni desbordamiento horizontal.

Resultado final de la versión 0.9.0 del 2026-08-11: **95 pruebas automáticas aprobadas en 74,489 s**, sin fallos.

## 15. Compuerta de Sesión B — bloque perioperatorio

- Migración `016_perioperative_module.sql` reversible, sin filas clínicas iniciales y con capacidades de lectura/escritura explícitas.
- Creación mínima que exige solo procedimiento planificado y no inventa urgencia, fechas, preparación, consentimiento ni checklist.
- Varias operaciones posibles por hospitalización, sin herencia hacia otro episodio.
- Guardado progresivo, historial de instantáneas, auditoría y conflicto optimista sin sobrescritura.
- Transiciones válidas; una operación realizada exige procedimiento y fecha, una cancelada exige motivo.
- Aislamiento por equipo y protección CSRF/permiso por HTTP.
- Integración trazable en SOAP y Modo visita, sin generar recomendaciones ni afirmar autorización.
- Interfaz propia con resumen esencial siempre visible y preparación/operación desplegables.
- Prueba estática de cuatro accesos principales y adaptación a una columna en pantalla pequeña.

Resultado automatizado de cierre: **121 pruebas aprobadas y 0 fallidas**. Consulta `docs/PERIOPERATIVE_MODULE.md` para el criterio de selección de campos y los límites del módulo.

## 16. Compuerta de Sesión C — tratamiento hospitalario refinado

- Migraciones `017`–`020` reversibles y sin contenido clínico inicial.
- Categorías farmacológicas/no farmacológicas compatibles y registros previos sin reclasificación automática.
- Conciliación itemizada, versionada, vinculable y sin creación automática de tratamientos.
- Suspensión/reanudación temporal con un solo intervalo abierto, motivo, fechas, historial y conflicto optimista.
- Tratamiento condicional con condición humana obligatoria y representación explícita en SOAP/Modo visita.
- Posible duplicación por nombre normalizado exacto, advertencia estructurada y confirmación explícita para continuar.
- Prueba HTTP integral de los cinco flujos, permisos, historial y contratos.
- Interfaz comprobada en navegador real, incluido viewport 390 × 844 px sin desbordamiento ni errores de consola.

Resultado automatizado de cierre: **130 pruebas aprobadas, 0 fallidas y 0 omitidas en 95,215 s**. Consulta `docs/TREATMENT_REFINEMENT.md` para definiciones, límites y preguntas abiertas.

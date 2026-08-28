# Registro guiado de ejecución — Ronda 1

**Versión:** 1.0  
**Fecha de inicio:** 11-08-2026  
**Estado:** Corrección 0.9.0 terminada; reanudación controlada pendiente de preflight humano

> [!danger] Privacidad
> Solo se registran los casos ficticios `PIL-R1-A`, `PIL-R1-B` y `PIL-R1-C`.

## Configuración confirmada

| Elemento | Registro |
|---|---|
| Participante | Jorge, fundador; único usuario |
| Datos | Exclusivamente sintéticos; prohibidos datos reales |
| Aplicación | WardOS 0.8.2 |
| Política | `synthetic-only` |
| Acceso | Censo visible y servidor disponible |
| Dispositivo | Computador |
| Navegador | Microsoft Edge |
| Disposición | Edge y Codex lado a lado, aproximadamente media pantalla cada uno |
| Fecha Cero ficticia | 01-07-2026 |
| Cronómetro | Externo, disponible |
| Guía | Codex pregunta y registra cada respuesta |
| Censo previo | Un paciente ficticio, alias `Luis Rex`; excluido de resultados R1 |

## Estado previo

- Casos ficticios confirmados: sí.
- Datos reales excluidos: sí.
- Evolucionar visible y operativo desde la acción principal: sí; práctica sin modificación de datos.
- Modo visita visible y operativo como vista en vivo, sin botón `Generar`: sí; práctica sin modificación de datos.
- Exposición a tarjetas futuras antes del piloto: no.
- Exposición a la pauta de control antes del piloto: no.
- Práctica de cronometraje: 5,13 segundos; excluida del análisis.
- Checklist previo: completo.
- Ronda iniciada: sí.

## Evento A1-CREACIÓN — Crear episodio vacío

| Campo | Registro |
|---|---|
| Fecha real | 11-08-2026 |
| Jornada simulada | F0 · 01-07-2026 |
| Caso | `PIL-R1-A` |
| Dispositivo | Computador · Edge · media pantalla |
| Duración | **55 segundos** |
| Resultado | Completado |
| Paciente abierto | Sí |
| Ficha inicial vacía | Sí |
| Contaminación por información futura | No conocida |
| Interpretación preliminar | Bajo umbral exploratorio de 2 minutos; sin herencia visible |

### Observación posterior A1-CREACIÓN

- Interrupciones externas: ninguna; proceso continuo.
- Tiempo válido para análisis principal: sí.
- Campos o botones confusos: ninguno.
- Pasos excesivos: ninguno percibido.
- Comentario textual de Jorge: “todo claro”.
- Errores o correcciones de campos: ninguno.
- Carga cognitiva: **1/5, muy baja**.
- Desviación del guion: ninguna.
- Clasificación del error principal: ninguno.
- Estado del evento: cerrado y válido para análisis.

## Evento A1.1 — Contexto clínico estable del ingreso

| Campo | Registro |
|---|---|
| Jornada/caso | F0 · `PIL-R1-A` |
| Duración | **1 minuto** |
| Datos solicitados | Hipertensión arterial, alergias sin información y anamnesis de 18 horas |
| Datos registrados | Ninguno |
| Datos no registrables | Los tres |
| Motivo | No se encontró un espacio apropiado antes de entrar a Evolucionar |
| Resultado | No completado por ausencia de lugar de ingreso adecuado |

### Separación de evidencia A1.1

- **Hecho observado:** ninguno de los tres datos estables pudo registrarse desde la ficha de ingreso sin usar Evolucionar.
- **Comentario textual de Jorge:** “No se puede registrar sin ingresar a Evolucionar; debería haber un espacio al ingreso del paciente para poner todos estos datos de ingreso (anamnesis remota)”.
- **Interpretación:** brecha entre el ingreso mínimo implementado y la necesidad confirmada de una anamnesis de ingreso completa, antecedentes y alergias separadas de la evolución diaria.
- **Clasificación preliminar:** P1; bloquea un flujo clínico central, sin evento de seguridad real en este piloto sintético.
- Interrupciones externas: ninguna; búsqueda continua.
- Tiempo válido para análisis principal: sí.
- Confirmación del usuario: no encontró un lugar de registro sin abrir Evolucionar.
- Carga cognitiva: **4/5, alta**.
- Estado del evento: cerrado y válido; resultado funcional `No cumple`.

## Evento A1.2 — Datos de apoyo y gestión

| Campo | Registro |
|---|---|
| Jornada/caso | F0 · `PIL-R1-A` |
| Duración | **15 min 36 s** |
| Resultado | Parcial; tiempo sobre señal de alerta propuesta de 15 min |
| Ecografía | Resultado no quedó registrado; Enter habría cerrado el ingreso y no se encontró edición |
| Bilirrubina directa | No registrada; no se encontró en el panel |
| Unidades de laboratorio | Omitidas por carga y tiempo del flujo |
| Fecha/hora de muestra | Omitidas; ubicación/orden no resultó claro |
| Prioridad de ronda | No registrada; botón no encontrado |
| Problema clínico | Registrado correctamente |
| Objetivo diario | Registrado correctamente |
| Plan humano | Registrado correctamente |
| Antimicrobiano | Registrado correctamente |
| Tres pendientes | Registrados correctamente |
| Laboratorios | Guardados parcialmente, pero algunos quedaron atribuidos incorrectamente a glucosa |
| Estado de revisión | Ningún laboratorio pudo marcarse como revisado |
| Carga mental | **5/5 · muy alta** |

### Hechos observados A1.2

- Se omitieron resultado de ecografía, bilirrubina directa, unidades, fecha/hora de muestra y prioridad personal.
- El usuario no encontró un mecanismo de edición de la ecografía después del cierre accidental.
- La carga textual dificultó encontrar apartados durante el flujo.

### Comentarios y propuestas de Jorge A1.2

- “Debería haber una parte para buscar el examen dirigido”.
- Las unidades podrían configurarse como predeterminadas.
- Fecha y hora de muestra deberían declararse al inicio antes de anotar exámenes.
- Podrían separarse apartados mediante pestañas/desplegables y colores distintos.

### Interpretación preliminar A1.2

- Flujo de resultados demasiado costoso para el contexto de sala y con omisiones de metadatos que afectan comparabilidad.
- Descubribilidad insuficiente del control de prioridad desde el flujo diario.
- Riesgo de pérdida/omisión cuando Enter cierra un formulario de imagen y la corrección no es visible.
- Interrupciones externas: ninguna; proceso continuo.
- Tiempo válido para análisis principal: sí, 15 min 36 s completos.
- Hallazgo posterior: **todos los laboratorios ingresados por la vía individual** quedaron registrados bajo el analito `Glucosa`; el usuario describe el flujo como “muy enredado”.
- Estado: piloto pausado antes del encuentro clínico para caracterizar y recuperar el error de laboratorio.
- Prueba de recuperación: al abrir `Corregir resultado`, Jorge confirmó explícitamente que no aparece un campo para cambiar el analito.
- Corrección improvisada: no realizada.
- Criterio de pausa: activado; el episodio no puede recuperar correctamente esos resultados desde la interfaz actual.
- Resultado metodológico: la Ronda 1 se interrumpió en A1.2. No se continuó a encuentro clínico, SOAP ni Modo visita con resultados mal asociados.

### Corrección posterior a la interrupción

- La reparación se realizó fuera de la ejecución de la ronda y no cambia su resultado observado.
- El ingreso individual ya no selecciona Glucosa automáticamente: comienza en `Selecciona un examen` y exige una selección humana.
- La interfaz usa `Examen` en lugar de `Analito`.
- `Corregir resultado` permite cambiar el examen y la fecha/hora de muestra, con nueva versión e historial.
- Verificación: 83 pruebas automatizadas aprobadas y comprobación visual sin errores de navegador.
- Recuperación posterior: Jorge corrigió manualmente los resultados mal asociados de `PIL-R1-A` usando la interfaz reparada.
- Alcance metodológico: esta recuperación confirma que el error ahora puede corregirse, pero no convierte A1.2 en un evento válido ni reanuda retrospectivamente la Ronda 1.

## Registro de eventos

Se añadirá una sección por ingreso, evolución, revisión SOAP, Modo visita y priorización.

## Revalidación posterior — `PIL-R1-B`

**Objetivo:** comprobar en un paciente ficticio nuevo que el ingreso individual exige seleccionar el examen, no asigna Glucosa automáticamente y conserva correctamente nombre, valor, unidad y fecha/hora.

- Paciente ficticio nuevo creado: sí.
- Ficha inicialmente vacía: confirmada por Jorge.
- Tiempo de creación: excluido; esta revalidación medirá solamente el flujo de exámenes.
- Estado: en ejecución.

### Resultado de revalidación del ingreso individual

| Campo | Resultado |
|---|---|
| Duración total | **1 min 17 s** para tres resultados |
| Examen asociado | Correcto en los tres registros |
| Unidad | No registrada; el significado del campo no resultó claro |
| Fecha/hora | Registrada correctamente, pero el ingreso repetido resultó muy tedioso |
| Error de asignación a Glucosa | No reapareció |
| Carga mental | **3/5** |

#### Comentarios y propuestas de Jorge

- Preferir que un resultado nuevo se considere del día actual, sin hora, salvo que el usuario especifique otro momento.
- Reducir u ocultar campos secundarios como unidad y rango informado por la fuente.
- Mostrar secciones principales como bloques desplegables: dispositivos activos, laboratorio, problema clínico y otras.

#### Interpretación preliminar

- La corrección de R1-006 supera la revalidación funcional inicial: la selección del examen quedó asociada correctamente.
- Persisten la carga de metadatos y la falta de claridad del campo `Unidad`; este resultado añade evidencia a R1-003.
- La petición de secciones desplegables añade evidencia a R1-005.
- Decisión confirmada por Jorge: `Hoy` será la fecha de muestra predeterminada y visible; la hora será opcional y otro día deberá seleccionarse manualmente. No debe existir una inferencia oculta de fecha.
- Decisión confirmada por Jorge: la unidad predeterminada debe mostrarse junto al campo `Valor`, no junto al nombre del examen; debe poder editarse y configurarse por examen desde la configuración de la aplicación.
- Decisión confirmada por Jorge: los bloques principales del espacio del paciente deben ser desplegables y los campos secundarios deben quedar bajo `Opciones avanzadas`.
- Pregunta abierta para una versión colaborativa: definir si las unidades predeterminadas serán preferencias personales, del equipo o del hospital. Para el piloto individual se tratarán como configuración personal.

### Implementación posterior a la revalidación

- Ingreso individual simplificado a tres campos esenciales: `Examen`, `Valor + Unidad` y `Fecha de muestra`.
- `Hoy` queda visible por defecto; la hora y el rango informado por la fuente están en `Opciones avanzadas`.
- La unidad predeterminada aparece junto a `Valor`, se completa al elegir el examen y sigue siendo editable.
- Se incorporó `Configuración · Unidades predeterminadas`, con preferencias personales por examen para el piloto.
- Evolucionar presenta nueve bloques principales desplegables, inicialmente cerrados.
- Verificación: 85 pruebas automatizadas aprobadas; revisión visual confirmó fecha 11-08-2026, PCR → mg/L, opciones avanzadas cerradas y ausencia de errores de navegador.
- Estado: implementación lista para revalidación humana; no se ingresaron ni modificaron datos de paciente durante la comprobación técnica.

### Segunda revalidación humana — ingreso simplificado

| Campo | Resultado |
|---|---|
| Caso | `PIL-R1-B` |
| Examen ficticio | Leucocitos 14,2 |
| Duración | **30 segundos** |
| Percepción | “El flujo está muchísimo mejor” |
| Nuevo problema | Los resultados permanecen desplegados debajo y la acción `Marcar revisado` añade carga y ruido visual |

- Comparación temporal: 1 min 17 s para tres resultados antes del rediseño versus 30 s para uno después; las cargas no son directamente equivalentes, pero la valoración cualitativa confirma mejoría.
- Ambigüedad clínica/producto: no eliminar todavía el estado `Revisado`, porque actualmente controla la incorporación del resultado a evolución/visita.
- Propuesta pendiente de confirmación: la casilla de confirmación del ingreso manual también constituirá la revisión humana; el resultado se creará como `Revisado` y los resultados previos se mostrarán en un bloque plegado.

### Decisión e implementación — confirmación y resultados anteriores

- Decisión confirmada por Jorge: no debe existir casilla ni botón `Marcar revisado`; pulsar `Registrar resultado` declara que el usuario comprobó y confirma el dato.
- El resultado manual nuevo queda internamente revisado y puede alimentar evolución, Modo visita y evidencia sin una segunda acción.
- Los resultados previos están dentro de `Resultados anteriores (n)`, cerrado por defecto.
- Al abrirlo, cada fila muestra solamente examen, valor con unidad y fecha. `Corregir o ver historial` queda plegado en un segundo nivel.
- Los resultados históricos registrados antes del cambio siguen disponibles para evolución/visita, sin exigir una transición manual inaccesible.
- Verificación: 85 pruebas aprobadas; interfaz sin casilla de revisión, sin botón `Marcar revisado`, cuatro resultados compactos visibles, sin desbordamiento en la fila y sin errores de navegador.
- Estado: listo para revalidación humana.
- Comparación de carga mental: descendió de 5/5 en A1.2 a 3/5 en la revalidación, pero no alcanzó un flujo de baja fricción.

### Decisión visual confirmada — paleta clínica hospitalaria

#### Decisiones confirmadas

- Conservar la estructura minimalista, pero utilizar colores más vivos y reconocibles en contexto hospitalario.
- Usar blancos y azules como identidad principal: azul profundo para navegación, azul clínico para acciones y azul claro para superficies informativas.
- Reservar el rojo para urgencias, prioridades críticas, tareas críticas o alertas vencidas que requieren atención; no usarlo como adorno ni en acciones rutinarias.
- Mantener ámbar para advertencias y verde exclusivamente para estados completados o correctos.

#### Implementación y verificación

- Se sustituyó la antigua identidad verde/beige por una paleta azul/blanco con jerarquía semántica de urgencia, advertencia y finalización.
- Se ajustaron navegación, botones, foco de teclado, formularios, tarjetas, ficha clínica, modo oscuro y metadatos del navegador.
- En media pantalla, la barra superior se compacta sin perder búsqueda, alerta, contraste ni acceso a nuevo paciente; se eliminó el desbordamiento horizontal observado durante la revisión.
- La comprobación automatizada de contraste aprobó texto, acciones, alertas, estados y foco en modo claro y oscuro.
- Verificación: **85 pruebas automatizadas aprobadas**, revisión visual del censo y la ficha `PIL-R1-B`, sin errores de navegador.

#### Propuestas

- Mantener esta paleta como base del piloto y ajustar saturación solamente si la revalidación humana identifica fatiga visual o baja discriminación entre prioridades.

#### Preguntas abiertas

- Ninguna decisión clínica depende de este cambio. Queda pendiente validar la preferencia visual durante el uso continuado del piloto.

## Entrevista final

Pendiente.

## Hallazgos y backlog

Pendiente.

## Reanudación controlada — WardOS 0.9.0

### Razón metodológica

La ejecución original se detuvo correctamente en A1.2. Desde entonces cambiaron el flujo de laboratorio, la organización del paciente, el ingreso clínico, los estudios y la prioridad. Por tanto:

- A1-CREACIÓN, A1.1 y A1.2 conservan sus resultados originales;
- las correcciones no convierten retrospectivamente un `No cumple` en `Cumple`;
- antes de continuar se realizan dos revalidaciones dirigidas y separadas;
- el encuentro A1 podrá completarse, pero se etiquetará como continuación posterior a cambio de versión y no como primera exposición limpia.

### Preflight de reanudación

| Elemento | Estado |
|---|---|
| Fecha real | 11-08-2026 |
| WardOS | 0.9.0 · verificación técnica completada |
| Política | `synthetic-only` · verificada |
| Integridad | SQLite `ok` · 13 migraciones |
| Pruebas | 95 aprobadas |
| Validación visual | Escritorio y 390 × 844 px, sin errores de consola |
| Censo visible para Jorge | Sí · confirmado en Edge el 12-08-2026 |
| Exclusión de datos reales | Sí · reconfirmada el 12-08-2026 |
| Cronómetro | Preparado · confirmado el 12-08-2026 |
| Tarjetas futuras cerradas | Sí · confirmado el 12-08-2026 |

### Secuencia acordada para continuar

1. Revalidar ingreso clínico A1.1 con los datos basales ya disponibles, sin inventar alergias.
2. Revalidar registro/edición de ecografía y prioridad personal A1.2; no repetir laboratorios ya recuperados salvo que el guion lo requiera expresamente.
3. Completar el encuentro clínico A1 y revisar el SOAP.
4. Preparar la visita A1 y cerrar F0.
5. Avanzar a F0+1 solo después de completar el instrumento y la pauta de control de F0.

### Separación de decisiones

**Confirmado:** se conserva toda la evidencia anterior, se usa únicamente información ficticia y la revalidación se mide separadamente.

**Propuesta metodológica aplicada:** completar A1 como continuación posterior a cambio de versión en vez de reiniciar el caso o borrar datos.

**Pregunta abierta no bloqueante:** decidir al cierre si los tiempos de 0.8.2 y 0.9.0 se presentan únicamente por evento o también como comparación descriptiva, sin combinarlos en una única mediana.

## Revalidación A1.1 — Ingreso clínico estable en 0.9.0

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Caso/jornada | `PIL-R1-A` · F0 |
| Versión | WardOS 0.9.0 |
| Duración | **1 minuto** |
| Antecedente solicitado | Hipertensión arterial |
| Anamnesis solicitada | 18 horas de fiebre, dolor en hipocondrio derecho e ictericia |
| Alergias | Conservadas correctamente como `Sin registrar` |
| Hallazgo de flujo | Al guardar una edición rutinaria, WardOS exige completar obligatoriamente `Motivo de edición` |
| Resultado final del guardado | Completado; hipertensión y anamnesis persistieron correctamente |
| Motivo escrito para permitir el guardado | `ingreso` |
| Carga cognitiva | **3/5 · moderada** |
| Legibilidad/navegación | Al bajar por el formulario cuesta reencontrar los títulos en la primera pasada; el usuario duda si su tamaño es insuficiente |
| Interrupciones externas | Ninguna; proceso continuo |

### Separación de evidencia A1.1 — revalidación

- **Hecho observado:** el formulario permitió mantener alergias como ausencia explícita; al guardar exigió un motivo de edición.
- **Comentario textual de Jorge:** “un error es que al darle al botón de guardar pide obligatoriamente rellenar el motivo de edición, yo sacaría eso”.
- **Comentario adicional:** “creo que no logro ver bien el texto al bajar, no sé si es muy pequeño el título, pero me cuesta encontrarlos a la primera pasada”.
- **Interpretación preliminar:** la anamnesis ya posee un espacio estable, pero una exigencia de trazabilidad diseñada para correcciones añade fricción a la completitud progresiva del ingreso. Además, la jerarquía visual de los encabezados pierde orientación durante el desplazamiento. Debe evaluarse separar `guardar/completar` de una corrección sustantiva que sí requiera motivo y reforzar navegación/legibilidad sin añadir más botones.
- **Propuesta del usuario:** retirar la obligatoriedad del motivo en el guardado rutinario.
- **Clasificación preliminar:** `Dato difícil de encontrar` + `Navegación`; guardado completado, sin pérdida ni invención de datos.
- **Estado:** evento cerrado y válido como revalidación posterior a cambio de versión; `Completado con fricción`.

## Revalidación A1.2 — Estudio de imagen recuperable y editable en 0.9.0

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Caso/jornada | `PIL-R1-A` · F0 |
| Versión | WardOS 0.9.0 |
| Duración | **1 min 49 s** |
| Borrador tras cerrar/reabrir | Recuperado íntegramente |
| Registro de ecografía | Completado correctamente |
| Edición/corrección | Encontrada y accesible |
| Dificultad propia del flujo | Ninguna declarada |
| Interrupciones externas | Ninguna; proceso continuo |
| Carga cognitiva | **2/5 · baja** |

### Separación de evidencia A1.2 — revalidación

- **Hecho observado:** el borrador se recuperó, la ecografía quedó registrada y la edición fue encontrada.
- **Comentario textual de Jorge:** “con este paso ninguna dificultad”.
- **Comentario adicional de Jorge:** le costó un poco encontrar la sección, pero lo atribuye a falta de uso/familiaridad con el sistema.
- **Interpretación preliminar:** la corrección 0.9.0 resuelve la pérdida y falta de edición observadas en R1-002. La descubribilidad conserva una fricción leve que debe observarse de forma longitudinal antes de atribuirla a diseño o aprendizaje.
- **Estado:** evento cerrado y válido; `Completado`, sin pérdida y con baja carga.

### Observaciones espontáneas durante la búsqueda de la sección

Estas observaciones no se atribuyen como errores del flujo de ecografía:

- **Alergias:** Jorge propone una selección inicial sí/no y, al elegir sí, un campo breve para especificar la sustancia; además solicita que una alergia positiva aparezca destacada en el cuadro inicial.
- **Ambigüedad identificada:** un binario sí/no no distingue `Sin registrar`, `Niega alergias` y `Alergia conocida`. La estructura definitiva queda pendiente; debe incluir sustancia y reacción cuando exista información.
- **Hábitos:** los campos de tabaco, alcohol y otras sustancias se perciben excesivamente grandes.
- **Prioridad:** los controles de prioridad se perciben excesivamente grandes.
- **Estado:** hallazgos de diseño registrados; no se implementan durante la medición.

## Revalidación A1.2 — Prioridad personal desde el censo en 0.9.0

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Caso/jornada | `PIL-R1-A` · F0 |
| Prioridad inicial | Alta |
| Acción de prueba | Alta → Media → Alta |
| Duración | **9 segundos** |
| Persistencia | Ambos cambios se guardaron |
| Descubribilidad | Control encontrado fácilmente |
| Dificultad o error | Ninguno |
| Prioridad final | Alta |
| Interrupciones externas | Ninguna; proceso continuo |
| Carga cognitiva | **1/5 · muy baja** |

### Interpretación preliminar

- La corrección 0.9.0 resuelve inicialmente R1-004: el control es visible, rápido y no exige motivo.
- La observación R1-013 sobre tamaño permanece como una mejora de densidad visual, no como impedimento funcional.
- El evento produjo dos cambios auditables de prueba y devolvió el caso a la prioridad clínicamente esperada del escenario.
- **Estado:** evento cerrado y válido; `Completado`.

## Evento A1-ENCUENTRO — Continuación posterior al cambio de versión

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Jornada/caso | F0 · `PIL-R1-A` |
| Versión | WardOS 0.9.0 |
| Duración | **4 min 6 s** |
| Encuentro inicialmente vacío | Sí |
| Encuentro confirmado | Sí |
| SOAP | Generado, pero permaneció dentro de una sección cerrada; Jorge tuvo que abrir SOAP |
| Interrupciones externas | Ninguna; proceso continuo |
| Carga cognitiva | **5/5 · muy alta** |
| Resultado | Completado con fricción importante |

### Hechos y comentarios observados

- En el control de fecha/hora, después de ingresar `01-07-2026`, el foco no avanzó de forma esperada a la hora y el valor podía quedar visualmente como `01 07 202608`; Jorge esperaba que `08` correspondiera a la hora.
- Cada dato de signos vitales exige además seleccionar un estado como registrado/no registrado; Jorge solicita retirar esa repetición.
- Jorge prefiere signos vitales en una lista vertical: nombre a la izquierda y campo de valor a la derecha.
- Aparecieron textos en inglés dentro de la evolución diaria; las cadenas exactas están pendientes de identificar.
- La sección de signos vitales se percibió visualmente muy deficiente.
- El SOAP requirió abrir manualmente una sección después de confirmar; falta aclarar si fue generado pero quedó plegado o si exigió otra acción de generación.

### Separación de evidencia

- **Hecho observado:** encuentro vacío y confirmado; 4:06; el SOAP no quedó directamente visible; hubo fricciones en fecha/hora, estados repetidos, presentación de signos vitales e idioma.
- **Comentario textual de Jorge:** “malísimo eso de tener que poner registrar o no, prefiero sacarlo”; “el ciclo vital me gustaría que fuera ordenado hacia abajo, y a la derecha que esté el cuadro para poner el valor”; “la parte de signos vitales está súper fea”.
- **Interpretación preliminar:** el principio de ausencia explícita sigue siendo necesario, pero su control actual impone carga repetitiva. Propuesta a validar: valor escrito implica `Registrado`; estados excepcionales quedan accesibles de forma secundaria. La fecha/hora necesita una captura menos dependiente del comportamiento nativo del navegador y el SOAP necesita transición visible después de confirmar.
- **Desviación/metodología:** continuación deliberada posterior a cambio de versión; no se usa como primera exposición limpia.

### Decisión de producto confirmada por Jorge

- En los cuadros de texto y valor del encuentro, contenido no vacío debe producir internamente `Registrado`.
- Un cuadro vacío debe producir internamente `Sin registrar`.
- Se elimina del flujo rutinario el selector visible repetido de estado junto a cada campo.
- La decisión aplica al piloto individual y debe implementarse después de cerrar la medición de la jornada; los estados históricos se conservan sin reescritura.
- Consecuencia aceptada para el flujo rutinario: no se solicitará clasificar cada vacío como `No evaluado`, `Desconocido` o `No aplica`.
- **Estado:** decisión confirmada, aún no implementada.

### Decisión adicional sobre creación de encuentros

- Al crear una evolución, WardOS debe asignar automáticamente la fecha y hora actuales.
- Se eliminan del flujo habitual los campos manuales `Inicio del período` y `Fin del período`.
- El usuario elige únicamente el tipo de encuentro: evolución diaria, evento, preoperatorio u otro tipo disponible.
- La hora automática debe quedar visible y auditada; no constituye una fecha clínica inventada por IA.
- **Pregunta abierta:** definir una vía explícita y trazable para documentación retrospectiva o corrección de una hora, sin devolver la carga de dos fechas al flujo rutinario.
- **Alcance metodológico:** decisión registrada durante la revisión SOAP; no se implementa hasta terminar la jornada medida.

## Evento A1-SOAP — Revisión y guardado

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Caso/jornada | `PIL-R1-A` · F0 |
| Duración | **5 min 8 s** |
| Número aproximado de correcciones | **Al menos 15** |
| Hallazgos inventados por WardOS | No observados |
| Corrección sustantiva | Sí; estructura y cobertura de Objetivo, examen y resultados |
| Guardado | Al pulsar `Guardar revisión del SOAP`, desapareció el contenido editado |
| Apto como texto base | No evaluable después del guardado por posible pérdida del texto corregido |
| Estado | **Prueba detenida por criterio de interrupción** |

### Evaluación clínica/estructural informada por Jorge

- Objetivo debería comenzar desde lo general y seguir una secuencia consistente: estado general, perfusión, hidratación, dolor, deposiciones, diuresis y piel, usando solo datos efectivamente ingresados.
- Faltó examen cardiopulmonar. Esto debe resolverse mediante mejor captura/recordatorio; WardOS no puede generarlo si no fue evaluado o registrado.
- El examen abdominal debe presentarse con orden semiológico. Ejemplo de estructura propuesta por Jorge: consistencia/depresibilidad, dolor y localización, signos peritoneales, masas, piel, visceromegalias y puño-percusión. Cada hallazgo debe provenir del profesional; la plantilla no afirma normalidad por defecto.
- Los exámenes de laboratorio estaban correctos en contenido, pero apareció la palabra inglesa `available`, que debe retirarse/traducirse.
- Orden de laboratorio preferido por Jorge: 1) hemograma, 2) electrolitos, 3) PAI, 4) perfil hepático, 5) perfil renal, 6) otros. Imágenes en un bloque separado.
- Debajo de los cuadros de texto aparecen demasiados elementos/metadatos; Jorge solicita retirarlos o reducirlos.

### Evento de interrupción

- **Hecho observado:** tras al menos 15 correcciones y 5:08 de revisión, guardar hizo desaparecer lo escrito.
- **Severidad preliminar:** P0 por posible pérdida de información confirmada; puede reclasificarse solo si el diagnóstico demuestra persistencia íntegra y un defecto exclusivamente visual.
- **Última acción segura:** texto corregido visible antes de guardar.
- **Instrucción:** no recargar, cerrar ni continuar editando la pantalla.
- **Aclaración visual:** los cuatro cuadros volvieron exactamente al SOAP inicial; no quedaron vacíos y no desapareció la sección. No hubo mensaje de error ni confirmación visible.
- **Diagnóstico de persistencia:** la base activa creó correctamente la versión 2 a las 00:13:14 UTC, pero los textos S/O/A/P guardados tienen los mismos largos y hashes que la versión 1 compuesta. Solo cambió `editedByUser=true`. Por tanto, las correcciones no persistieron.
- **Límite localizado:** el servidor versionó exactamente el contenido anterior que recibió; no existe una revisión oculta con los textos de Jorge. El fallo ocurrió antes o durante la captura del formulario en el cliente.
- **Reproducción aislada:** se creó una copia SQLite íntegra y un servidor local separado. Cuatro textos diagnósticos distintos se guardaron y recargaron correctamente como versión 3. El fallo no fue reproducible de forma determinista en ese intento.
- **Conclusión:** P0 confirmado e intermitente. Una reproducción exitosa no reduce severidad porque el trabajo real de la sesión se perdió.
- **Corrección defensiva propuesta:** mantener un búfer de edición actualizado por cada evento de entrada; autosalvar o recuperar el borrador; enviar ese búfer y comprobar que la respuesta contenga exactamente los mismos textos antes de sustituir la pantalla. Si no coincide, conservar el texto visible y mostrar un error bloqueante.
- **Estado:** Ronda 1 pausada hasta implementar y revalidar la protección contra pérdida.

## Sesión de corrección posterior a R1-024 — fuera de la medición

**Fecha real:** 12-08-2026  
**Alcance:** desarrollo y validación; no se suma a los tiempos ni cambia el resultado de A1-SOAP.  
**Estado de la ronda:** pausada.

### Decisión confirmada por Jorge

Jorge autorizó detener la ejecución medida e implementar la protección P0 junto con las correcciones acumuladas antes de continuar.

### Cambios implementados

1. **Protección del SOAP**
   - cada evento de edición actualiza una memoria estable de S/O/A/P;
   - los cuatro textos se autoguardan en un búfer SQLite separado por usuario y borrador;
   - al reabrir o recargar se muestra el búfer recuperado, no el texto versionado anterior;
   - `Guardar revisión del SOAP` envía la memoria estable, no depende de releer los cuadros al último instante;
   - WardOS compara exactamente la respuesta persistida con los cuatro textos enviados antes de redibujar;
   - ante error o discrepancia conserva el texto visible, muestra un error bloqueante y no habilita copiar/registrar;
   - el búfer se elimina únicamente después del guardado versionado correcto.
2. **Encuentro clínico rutinario**
   - el usuario elige solo el tipo;
   - fecha y hora actuales se asignan automáticamente y se muestran como un único momento;
   - desaparecen los selectores repetidos de estado: contenido = `Registrado`; vacío = `Sin registrar`;
   - signos vitales se presentan en lista vertical, nombre a la izquierda y valor/unidad a la derecha;
   - después de confirmar, se abre y enfoca automáticamente el SOAP nuevo.
3. **Examen y composición**
   - se agregaron perfusión/hidratación, examen respiratorio, cardiovascular, abdomen ordenado y piel;
   - funciones y soporte incorporan alimentación, deposiciones y observaciones registradas;
   - laboratorio se agrupa como hemograma, electrolitos, inflamación, perfil hepático, perfil renal y otros;
   - imágenes/procedimientos se redactan en líneas separadas;
   - estados y nombres técnicos visibles se traducen;
   - la trazabilidad queda reunida en un único desplegable.
4. **Ingreso y densidad visual**
   - el motivo de completitud progresiva deja de ser obligatorio;
   - alergias distinguen `Sin registrar`, `Niega alergias` y `Alergia conocida`; una alergia conocida exige detalle y se destaca en cabecera;
   - tabaco, alcohol y otras sustancias usan campos compactos;
   - prioridad Alta/Media/Baja usa controles compactos;
   - títulos de secciones se reforzaron y permanecen orientadores durante el desplazamiento.

### Verificación realizada

| Comprobación | Resultado |
|---|---|
| Suite automatizada completa | **98/98 aprobadas** |
| Migraciones | **14 aplicadas**; migración 014 con rollback probado |
| Integridad SQLite | `ok` |
| Contraste claro/oscuro | Aprobado |
| Sintaxis JavaScript/Python | Aprobada |
| Creación de encuentro sin fechas manuales | Un único momento automático; aprobado |
| Selectores rutinarios de estado | 0 visibles |
| Filas de signos vitales | 9 visibles en orden vertical |
| Confirmación de encuentro | SOAP nuevo abierto y foco en `soap__S` |
| Autoguardado SOAP | `Cambios protegidos automáticamente` |
| Recarga con cambios pendientes | Cuatro textos recuperados exactamente |
| Guardado SOAP | Cuatro textos persistidos exactamente; sin error de consola |

### Preguntas abiertas preservadas

- ¿Qué significa exactamente `PAI` en el orden de laboratorio solicitado y qué exámenes debe contener? Hasta confirmarlo, WardOS usa la etiqueta no ambigua `Inflamación` y no crea un catálogo denominado PAI.
- ¿Cómo debe documentarse una evolución retrospectiva o corregirse su hora sin devolver inicio/fin al flujo rutinario? No se cerró esta decisión.

### Próximo paso permitido

Ejecutar únicamente una **microprueba humana de seguridad del SOAP** en Edge, con cuatro textos ficticios distintos:

1. editar S/O/A/P;
2. esperar el indicador de protección automática;
3. recargar o cerrar/reabrir la ficha;
4. comprobar que los cuatro textos reaparecen;
5. guardar;
6. confirmar que los cuatro permanecen idénticos.

Si cualquiera cambia o desaparece, se detiene de nuevo. Si todos persisten, se documenta el resultado y recién entonces puede retomarse la preparación de visita A1 y el cierre de F0.

## Microprueba humana de seguridad SOAP — 12-08-2026

**Caso:** `PIL-R1-A` · **Navegador:** Edge · **Condición:** fuera de medición.

| Paso | Resultado observado por Jorge |
|---|---|
| Editar S/O/A/P con cuatro textos de prueba | Correcto |
| Esperar autoguardado | Apareció `Cambios protegidos automáticamente` |
| Recargar sin guardar | Reaparecieron los cuatro textos, incluida la segunda línea de Objetivo |
| Guardar revisión | Los textos permanecieron; no regresó el contenido generado anterior |
| Segunda recarga | Los cuatro textos guardados permanecieron |

**Resultado P0:** aprobado. El defecto R1-024 no se reprodujo y la protección fue validada por el usuario.

### Hallazgos durante el cierre

- R1-025: Jorge no identificó el aviso transitorio de guardado. Se implementó un estado persistente y destacado dentro del SOAP.
- R1-026: al abrir el historial, la sesión había expirado exactamente después de ocho horas. El diálogo del paciente ocultó el acceso y mostró `Sesión no válida o expirada`, código `a55f1f49f4a486c3`. Los datos SOAP ya estaban guardados y permanecieron intactos.
- Se corrigió la expiración para cerrar diálogos, mostrar el acceso y explicar que los datos guardados se conservan.

### Próxima comprobación permitida

Reingresar, confirmar que el SOAP muestra `SOAP guardado y comprobado sección por sección` y abrir su historial. Si ambos pasos funcionan, cerrar R1-025/R1-026 y reanudar la ronda desde la preparación de visita A1.

### Revalidación tras reingreso

- El estado persistente `SOAP guardado y comprobado sección por sección` fue visible para Jorge: R1-025 aprobado.
- El historial cargó correctamente cinco versiones con autor y fecha; no repitió el error de sesión.
- Nuevo R1-027: el mismo botón no cerraba el historial y los tipos de versión se mostraban como códigos técnicos en inglés.
- Se implementó alternancia `Ver historial` / `Ocultar historial` y traducción a `Revisión guardada`, `Borrador generado` y demás estados cotidianos.

### Cierre de la compuerta y reanudación

- Jorge confirmó en `PIL-R1-A` que el SOAP seguía visible y que el historial abría, cerraba y mostraba estados en español.
- La aparente ausencia del SOAP correspondía a haber abierto `PIL-R1-B`; no existió pérdida ni filtrado incorrecto del borrador de A.
- Jorge confirmó que pulsó `Copiar texto` accidentalmente. La copia quedó auditada como v6 y no modificó el contenido ni lo registró en la ficha hospitalaria. Se abre R1-028 para revisar la jerarquía de esa acción, sin bloquear la ronda.
- **Decisión metodológica:** compuerta R1-024 cerrada. Ronda 1 reanudada el 12-08-2026.
- **Punto de continuación:** preparación de visita de `PIL-R1-A` y cierre de F0, manteniendo separados los tiempos previos, la microprueba y los eventos posteriores al cambio de versión.

## PIL-R1-A · F0 · Preparación de visita

| Campo | Registro |
|---|---|
| Fecha real | 12-08-2026 |
| Caso/jornada | `PIL-R1-A` · F0 |
| Tipo de evento | Preparación de visita |
| Duración | **5 minutos** |
| Completado | Sí, completamente con los datos disponibles en WardOS |
| Dato difícil de encontrar | Ninguno; todo fue fácil de localizar |
| Información insuficiente | Jorge percibe que falta mucha información, pendiente distinguir dato clínico no registrado de dato omitido por la vista |
| Interrupción externa | Ninguna informada |
| Carga cognitiva | **2/5 · baja** |
| Confianza para presentar | **3/5 · moderada** |
| Utilidad de Modo visita | **4/5 · alta** |
| Utilidad del SOAP para preparar la visita | **1/5 · nula/muy baja**; el SOAP no aparece en Modo visita |
| Pendiente olvidado o casi olvidado | No; Jorge indica que deberían quedar más resaltados |
| Dato en paciente equivocado | No |
| Problema técnico o de navegación | No |
| Otra omisión recordada | No; además del tratamiento actual y detalle de ecografía, considera que estaba lo esencial |

### Comentarios espontáneos posteriores al cronómetro

- La `Presentación breve` no aporta y debería retirarse.
- El bloque 2 tiene tipografía inconsistente, información redundante y un orden visual poco satisfactorio.
- En el bloque 3, los elementos no registrados deberían omitirse en vez de mostrarse repetidamente.
- Los signos vitales deben incluir unidades; el laboratorio también debe conservar unidades y seguir el orden clínico acordado.
- Las curvas ocupan demasiado espacio: deberían mostrarse como cuadros menores bajo una acción desplegable.
- La ecografía no es útil si Modo visita no muestra el hallazgo o resultado.
- En el bloque 4, `Propuesto por el usuario` y `Plan humano` resultan innecesarios o poco naturales; Jorge prefiere `Plan` y una presentación visual más simple.
- Faltó una presentación clara del **tratamiento actual** del paciente.
- Los pendientes fueron recuperables, pero deberían tener mayor prominencia visual.

Estos comentarios se registraron después de detener el cronómetro. No modificaron la duración del evento y no se implementarán antes de completar el instrumento F0.

### Checklist de preparación de visita · parte 1

| Elemento | Resultado |
|---|---|
| Identificador y edad | Sí |
| Días hospitalizado | Sí |
| Día posoperatorio | No aplica |
| Día de antibiótico | **No** |
| Motivo de hospitalización | Sí |
| Antecedentes relevantes | Sí, pero no se muestra el tratamiento de la patología de base |
| Trayectoria desde ingreso | **No**; solo aparecen ingreso y estado actual |
| Estado actual | Sí |
| Examen físico actual | Sí |

### Checklist de preparación de visita · parte 2

| Elemento | Resultado |
|---|---|
| Último laboratorio | Sí |
| Tendencia principal | Sí |
| Imagen/resultado cualitativo | **No** |
| Tratamiento recibido o actual | **No** |
| Objetivos y progreso | Sí |
| Pendientes | Sí |
| Interconsulta | **No aplica** tras comparar con la pauta: A1 no tenía una interconsulta activa |
| Próximo paso | Sí |
| Información ausente importante | **No**; la vista no indica claramente qué información relevante falta |

**Resultado final del checklist tras pauta:** 10 `Sí` sin salvedad, 1 `Sí` con salvedad, 5 `No` y 2 `No aplica`. El usuario pudo prepararlo con lo disponible, pero la cobertura para una presentación clínica completa fue parcial por imagen, tratamiento, trayectoria, día de antimicrobiano y ausencias relevantes no representadas.

### Comparación posterior con pauta congelada A1

- Coincidencias recuperadas: identidad, hospitalización, motivo, antecedente, estado actual, examen, laboratorio, tendencias, objetivos, pendientes y próximo paso.
- Omisiones confirmadas respecto de datos esperados/registrados: hallazgo ecográfico, antimicrobianos iniciados/tratamiento actual y día de antimicrobiano.
- Ausencia que debía seguir explícita: alergias `Sin registrar`; Modo visita no ofreció una síntesis clara de ausencias importantes.
- La interconsulta era `No aplica` en A1; su cobertura se evaluará recién en A2.
- El SOAP existía y estaba protegido, pero no se presentó dentro de Modo visita; utilidad declarada 1/5.

### Cierre de F0

- Evento de preparación de visita cerrado: 5 minutos, sin interrupción, carga 2/5, confianza 3/5, utilidad de Modo visita 4/5 y utilidad del SOAP en esta vista 1/5.
- No hubo mezcla de pacientes, error técnico, navegación bloqueante ni pendiente olvidado.
- F0 se considera **completado metodológicamente**, pero el resultado funcional de Modo visita es **parcial**.
- Los eventos previos al P0, las revalidaciones y la preparación de visita permanecen como mediciones separadas.
- Próxima jornada permitida: F0+1. Solo al comenzar se revelan `PIL-R1-A · Día 2` y `PIL-R1-B · Día 1`.

## Inicio de F0+1

- Inicio autorizado por Jorge el 12-08-2026.
- Tarjetas reveladas: `PIL-R1-A · Día 2` y `PIL-R1-B · Día 1`, ambas versión 1.0 congelada.
- No se reveló información de F0+2 ni de jornadas posteriores.
- Primer evento previsto: priorización de ronda con dos pacientes activos.

### F0+1 · Priorización de ronda

| Campo | Registro |
|---|---|
| Duración | **10 segundos** |
| PIL-R1-A | Alta |
| PIL-R1-B | Media |
| Dificultad | Ninguna |
| Completado | Sí |
| Autoría | Decisión personal de Jorge; WardOS solo la registra |
| Información futura | No expuesta |

## Sesión automatizada de cierre — checkpoint 1

**Fecha real:** 12-08-2026  
**Participación de Jorge:** ninguna durante la ejecución.  
**Base:** copia sintética aislada; la base activa no fue modificada.

### Frente B · Modo visita · ítem 3

- Unidad cerrada: mostrar resultados completos de imágenes y procedimientos.
- Modo visita muestra tipo, fecha, estado, texto completo confirmado y señal de hallazgo relevante.
- La interfaz prioriza `human_summary` cuando existe y utiliza `report_text` como respaldo; no interpreta el resultado.
- Validación visual: escritorio 1280×800 y celular 390×844, sin desplazamiento horizontal y sin errores o advertencias de consola.
- Se actualizó la versión de caché estática para que el navegador reciba el cambio.
- Pruebas dirigidas: **3/3 aprobadas**.
- Estado de Frente A sin cambios en este checkpoint: quedan 10 encuentros, 3 priorizaciones y 4 jornadas automatizables; entrevista final humana fuera de alcance.
- Estado de Frente B: 1 de 12 ítems cerrado; 11 pendientes.
- Pregunta abierta: fuente estructurada del tratamiento hospitalario actual no antimicrobiano.
- Regresión de cierre: compilación Python, sintaxis JavaScript y **99/99 pruebas automáticas aprobadas** en 59,109 s.
- Instancia sintética temporal detenida y puerto 8044 liberado; no quedó ningún proceso de validación abierto.
- Informe autocontenido: `outputs/wardos-pilot/docs/AUTOMATED_ROUND1_CHECKPOINT_2026-08-12.md`.

## Sesión prolongada automatizada — checkpoint 2

**Fecha real:** 18-08-2026  
**Participación de Jorge:** ninguna durante la ejecución.  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 2

- Unidad cerrada: trayectoria clínica breve desde el ingreso.
- La cronología incluye exclusivamente encuentros confirmados/corregidos y excluye borradores.
- Los encuentros diarios se ordenan del más antiguo al más reciente; el último queda identificado como `Más reciente`.
- El encuentro de ingreso no se repite en la trayectoria porque ya se presenta en el contexto de ingreso.
- Cada hito muestra fecha, tipo, relato subjetivo y hasta cuatro hallazgos del examen físico efectivamente registrados.
- WardOS no etiqueta mejoría, deterioro ni estabilidad.
- Validación visual: 1280×800 y 390×844; sin desplazamiento horizontal ni errores de consola.
- Pruebas dirigidas: **3/3 aprobadas**; se agregó una prueba específica de orden, confirmación y ausencia de borradores.
- Estado de Frente B después de este checkpoint: 2 de 12 ítems cerrados; 10 pendientes.

## Sesión prolongada automatizada — checkpoint 3

**Fecha real:** 18-08-2026  
**Entorno:** desarrollo local; datos exclusivamente sintéticos.  
**Base:** instancia aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 4

- Unidad cerrada: unidades adyacentes a signos vitales y laboratorios.
- Los signos vitales muestran la unidad registrada en el encuentro confirmado.
- Cada fila de laboratorio presenta examen, valor y unidad como una sola unidad visual; si falta la unidad, WardOS muestra `Unidad sin registrar` y no aplica una por inferencia.
- Validación visual: cinco laboratorios sintéticos, escritorio 1280×800 y celular 390×844, sin desbordamiento horizontal.
- Pruebas dirigidas: 3/3 aprobadas y sintaxis JavaScript válida.
- Pendiente separado: aplicar el orden clínico acordado a los exámenes.

## Sesión prolongada automatizada — checkpoint 4

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 5

- Unidad cerrada: orden clínico visible del laboratorio actual.
- Secuencia aplicada: Hemograma, Electrolitos, Parámetros inflamatorios, Perfil hepático, Perfil renal y Otros.
- Solo aparecen grupos que contienen resultados; dentro de cada grupo los exámenes se ordenan alfabéticamente.
- Validación visual con leucocitos, sodio, PCR, bilirrubina total, creatinina y glucosa: orden completo en escritorio 1280×800 y celular 390×844, sin desborde horizontal.
- Pruebas dirigidas: **4/4 aprobadas**; se añadió una prueba específica del orden y del contrato de unidad.
- Estado acumulado del Frente B: 4/12 ítems cerrados; 8 pendientes.

## Sesión prolongada automatizada — checkpoint 5

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 6

- Unidad cerrada: curvas de laboratorio compactas y desplegables.
- `Curvas de tendencia` aparece cerrado por defecto e informa el número de exámenes disponibles.
- Al abrirlo muestra las curvas y su cambio numérico; la advertencia de que WardOS no infiere mejoría ni deterioro permanece dentro del bloque.
- Validación visual: seis curvas; control cerrado de 36 px en escritorio y 52 px en celular; apertura correcta y sin desborde horizontal en 1280×800 y 390×844.
- Pruebas dirigidas: **4/4 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 5/12 ítems cerrados; 7 pendientes.

## Sesión prolongada automatizada — checkpoint 6

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 11

- Unidad cerrada: simplificación de tipografía, redundancia y rótulos del plan.
- Se retiró `Presentación breve · lectura <30 s`; la vista comienza directamente con los cuatro bloques útiles.
- El bloque 2 usa una jerarquía uniforme: motivo de hospitalización, condición al ingreso, antecedentes y problemas, evaluación clínica de ingreso y trayectoria.
- En el bloque 4 se usa `Plan`; el estado inicial del objetivo no aparece como `Propuesto por usuario` y las sugerencias WardOS permanecen visual y semánticamente separadas del plan clínico.
- Validación con objetivo y plan ficticios: texto correcto en 1280×800, adaptación vertical en 390×844 y ausencia de desborde horizontal.
- Pruebas dirigidas: **5/5 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 6/12 ítems cerrados; 6 pendientes.

## Sesión prolongada automatizada — checkpoint 7

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 7

- Unidad cerrada: prominencia visual y orden de pendientes abiertos.
- Los pendientes se muestran antes de objetivos y plan, ordenados por prioridad y luego por plazo.
- Cada pendiente conserva acción, prioridad, responsable, estado y fecha límite; la ausencia de plazo se declara sin inferirla.
- Prioridades alta y crítica usan fondo rojo tenue y borde `#b4232c`; se corrigió además la misma variable de color inexistente en hallazgos relevantes de imágenes.
- Validación con pendiente ficticio de prioridad alta: escritorio 1280×800 y celular 390×844, sin desborde horizontal; adaptación vertical correcta en móvil.
- Pruebas dirigidas: **5/5** y comprobación final **2/2** aprobadas.
- Estado acumulado del Frente B: 7/12 ítems cerrados; 5 pendientes.

## Sesión prolongada automatizada — checkpoint 8

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 10

- Unidad cerrada: último SOAP guardado disponible dentro de Modo visita.
- `SOAP más reciente` permanece cerrado por defecto y muestra estado, autor, actualización y versión.
- Al abrir presenta Subjetivo, Objetivo, Análisis y Plan en modo de solo lectura; no contiene inputs, textareas ni botones de copia/registro.
- Si existe un buffer no guardado, el bloque declara que está mostrando la última versión guardada y no expone el texto transitorio.
- El contrato visible dirige la edición a Evolucionar y recuerda que WardOS no registra el texto en la ficha hospitalaria.
- Validación con SOAP ficticio completo: control cerrado de 42 px, cuatro secciones al abrir, 1280×800 y 390×844 sin desborde horizontal.
- Pruebas dirigidas: **5/5 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 8/12 ítems cerrados; 4 pendientes.

## Sesión prolongada automatizada — checkpoint 9

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 9

- Unidad cerrada: omisión de vacíos rutinarios con resumen compacto de ausencias esenciales.
- Se omiten trayectoria, laboratorio, tendencias, imágenes, SOAP y secciones de contexto cuando no contienen información; no se generan tarjetas vacías.
- `Información importante pendiente` conserva: edad, días hospitalizado, motivo, alergias, evolución/signos/examen de hoy, laboratorio actual, plan y SOAP, aplicados según contexto.
- No se interpreta una ausencia como normalidad ni se completan datos por defecto.
- Validación con un caso completo salvo alergias: la alerta mostró únicamente `Alergias`; los otros `Sin registrar` visibles correspondieron al contrato antimicrobiano y a una unidad realmente ausente.
- Validación visual 1280×800 y 390×844, sin desborde horizontal; alerta vertical en móvil.
- Pruebas dirigidas: **5/5 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 9/12 ítems cerrados; 3 pendientes.

## Sesión prolongada automatizada — checkpoint 10

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 12

- Unidad cerrada: protección de la acción de copia frente a pulsaciones accidentales.
- `Copiar texto` ya no aparece entre las acciones principales del SOAP; queda bajo `Copiar para ficha hospitalaria`, cerrado por defecto.
- Al abrir se explica que solo copia la versión revisada al portapapeles y no registra en la ficha; el botón se denomina `Copiar texto revisado`.
- La acción permanece dentro del formulario, por lo que cambios SOAP pendientes continúan deshabilitando copia y registro.
- Validación visual: control cerrado de 35,5 px, apertura a 122 px, escritorio 1280×800 y celular 390×844 sin desborde; no se ejecutó una copia real durante la prueba.
- Pruebas dirigidas: **5/5 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 10/12 ítems cerrados; 2 pendientes.
- Pregunta abierta preservada: decidir si copiar debe seguir cambiando el estado de la evolución a `COPIED` o ser únicamente un evento auditado.

## Sesión prolongada automatizada — checkpoint 11

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 8

- Unidad cerrada: medicación habitual localizable y separada del tratamiento hospitalario.
- `Tratamiento habitual` presenta medicamentos habituales y terapia antitrombótica únicamente cuando fueron registrados.
- El contenido se retiró de la lista general de anamnesis para evitar duplicación; no se clasifica como tratamiento hospitalario actual.
- Validación con `Losartán ficticio 50 mg por vía oral cada 24 horas`: una sola aparición, fondo azul clínico, 1280×800 y 390×844 sin desborde.
- Pruebas dirigidas: **4/4 aprobadas** y sintaxis JavaScript válida.
- Estado acumulado del Frente B: 11/12 ítems cerrados; 1 pendiente.

## Sesión prolongada automatizada — checkpoint 12

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada en puerto 8045; base activa sin modificaciones.

### Frente B · Modo visita · ítem 1 — subunidad antimicrobiana

- Subunidad cerrada: tratamiento antimicrobiano actual y día de curso.
- El bloque muestra únicamente cursos activos registrados con fármaco, día calculado, vía e indicación; la identificación conserva fármaco/día/estado para la presentación inicial.
- Se extendió el resumen backend con vía e indicación y la vista consume además el curso estructurado completo; no deriva tratamiento desde texto libre del plan.
- Validación con ceftriaxona ficticia: `Día 9 · Vía intravenosa · Indicación abdominal ficticia`, 1280×800 y 390×844 sin desborde.
- Pruebas dirigidas: **5/5** y comprobación final **3/3** aprobadas; sintaxis JavaScript válida.
- La interfaz declara el límite: otros tratamientos hospitalarios todavía no tienen fuente estructurada.

### Decisión no cerrada

- El ítem 1 completo permanece abierto por el tratamiento hospitalario no antimicrobiano.
- No es seguro tratar el plan clínico como medicación vigente o administrada.
- El modelo futuro debe decidir al menos: fármaco, dosis, vía, frecuencia, modalidad programada/PRN, inicio, suspensión, indicación, estado de conciliación y procedencia humana.
- Estado acumulado honesto del Frente B: **11/12 ítems cerrados + subunidad antimicrobiana del ítem 1 cerrada**.

## Sesión prolongada automatizada — cierre técnico

**Fecha real:** 18-08-2026  
**Base:** instancia sintética aislada; base del piloto asociada a 8042 sin modificaciones.

- Compilación completa: aprobada.
- Sintaxis JavaScript: aprobada.
- Regresión integral: **109/109 pruebas aprobadas** en 102,265 segundos.
- Revisión visual final: escritorio 1280×800 y celular 390×844 sin desborde horizontal.
- El fixture sintético reutilizable quedó en `scripts/seed_visit_mode_qa.py`.
- Se consolidó el cierre en `docs/AUTOMATED_ROUND1_CHECKPOINT_2026-08-18.md`.
- El puerto temporal 8045 quedó libre. Al cierre, 8042 no estaba escuchando; esta sesión no lo detuvo ni lo reinició.
- Próximo bloque: diseñar el tratamiento hospitalario no antimicrobiano como dato estructurado y luego realizar una revalidación humana breve de los flujos afectados.

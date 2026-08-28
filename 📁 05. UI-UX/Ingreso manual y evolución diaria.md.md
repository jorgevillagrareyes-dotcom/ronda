# Ingreso manual y evolución diaria

**Versión:** 1.2 · **Estado:** Ingreso completo 0.9.0 implementado y verificado en simulación

## Objetivo

Permitir que el usuario agregue manualmente un paciente al censo y, cada día, registre de forma ordenada cómo ha estado, qué encontró, qué muestran sus exámenes y cuál es su evaluación y plan.

WardOS es una herramienta de gestión y apoyo. Registrar información no ejecuta una conducta sobre el paciente ni reemplaza la ficha hospitalaria oficial.

## Ingreso de paciente

### Decisiones confirmadas sobre ficha nueva

- Crear un paciente genera una ficha clínica vacía; no clona, hereda ni reutiliza datos de otro paciente o caso demostrativo.
- La creación inicial solo solicita alias o identificador local, edad, cama, día hospitalizado y motivo de hospitalización.
- Después de crearla, WardOS abre el formulario de ingreso para cargar desde cero historia, antecedentes, hemodinamia, examen, laboratorio, imágenes, manejo, problemas y pendientes.
- Los ejemplos se muestran únicamente como `placeholder`; nunca constituyen valores guardados.
- Un campo no completado permanece vacío y se presenta como **Sin registrar**. WardOS no interpreta el vacío como normal, negativo o no aplicable.
- Laboratorios, problemas, imágenes, tratamientos, dispositivos, evolución y pendientes quedan aislados por paciente.
- Guardar un ingreso incompleto conserva los datos efectivamente escritos y mantiene una lista visible de información faltante.

El formulario mínimo incluye:

- identificador y datos demográficos necesarios;
- servicio, ubicación y cama;
- fecha/días de hospitalización;
- causa de hospitalización;
- anamnesis e ingreso resumidos;
- patologías de base;
- procedimientos y día postoperatorio;
- antibióticos y día de tratamiento;
- responsable actual;
- problemas y pendientes iniciales.

Durante diseño, demostraciones y pruebas solo se utilizan datos ficticios.

## Prioridad de la ronda

Cada usuario puede ordenar personalmente su ronda al inicio de la jornada:

1. ver primero;
2. ver después;
3. ronda habitual;
4. sin prioridad manual.

El orden manual debe convivir con indicadores visibles de deterioro, tareas críticas, resultados nuevos y decisiones tiempo-dependientes. WardOS nunca oculta un indicador clínico porque el usuario asignó otra prioridad.

## Evolución diaria

Al abrir un paciente, el usuario registra:

1. relato de cómo ha estado desde la última evaluación;
2. síntomas y eventos intercurrentes;
3. signos vitales, oxígeno, dolor, diuresis y balance cuando correspondan;
4. examen físico actual, detallado y dirigido por la patología;
5. heridas, drenajes, ostomías y otros dispositivos;
6. laboratorio e imágenes actuales;
7. evaluación clínica;
8. objetivos, plan humano y pendientes.

El examen previo se muestra como referencia de solo lectura. Ningún hallazgo se copia como actual sin confirmación explícita.

### Implementación I3 disponible

- Crear encuentro exige tipo, inicio y fin del período; no presupone “hoy” ni un rango implícito.
- El formulario nace vacío y cada dato puede declararse registrado, no evaluado, no aplicable, desconocido o faltante.
- El borrador persiste en el servidor; confirmar lo vuelve inmutable salvo corrección versionada con motivo.
- El examen físico se organiza por estado general, cardiovascular, respiratorio, abdominal, extremidades/vascular, neurológico, sitio quirúrgico y texto dirigido adicional.
- Los dispositivos activos aparecen para observación del período, con características y débito/unidad.
- La composición SOAP, análisis y plan en texto pertenecen a I4; I3 no finge que el encuentro es una evolución oficial.

## Laboratorio

El usuario puede ingresar resultados manualmente en cualquier momento. Cada resultado conserva:

- paciente;
- examen, valor y unidad;
- fecha y hora;
- rango de referencia cuando esté disponible;
- procedencia y autor de la transcripción;
- estado manual: disponible, revisado o incorporado a una decisión;
- asociación con el encuentro y problema clínico.

Los exámenes seriados muestran curvas por día o fecha según [[Laboratory Panel]].

## Guardado y trazabilidad

- Guardar borrador no equivale a registrar una evolución.
- Registrar evolución conserva autor, fecha y hora.
- Corregir no borra el contenido previo; crea una nueva versión.
- WardOS no incluye firma o aprobación por supervisor.
- Las sugerencias aparecen separadas del plan humano y no modifican datos ni tareas automáticamente.

## Criterios de aceptación

- Agregar un paciente ficticio al censo en menos de dos minutos.
- Abrir inmediatamente una ficha de ingreso vacía, sin antecedentes, exámenes, tratamientos ni evolución precargados.
- Impedir que un paciente nuevo muestre datos pertenecientes al caso demostrativo u otro paciente.
- Mostrar como **Sin registrar** cada dato faltante, sin completarlo automáticamente.
- Asignar prioridad de ronda desde su fila.
- Abrir la evolución desde el paciente con una sola acción.
- Registrar el conjunto mínimo diario sin duplicar información.
- Añadir un laboratorio y verlo en su curva cuando exista una serie cuantitativa comparable por unidad exacta.
- Distinguir el examen actual del previo.
- Distinguir plan humano, datos transcritos y sugerencias WardOS.

## Preguntas abiertas

- ¿Qué campos del ingreso son obligatorios en todos los servicios?
- ¿La prioridad de ronda seguirá siendo personal o añadirá una capa compartida al activar colaboración?
- ¿Qué signos vitales deben transcribirse como valor puntual y cuáles como rango de 24 horas?
- ¿Qué paneles de laboratorio se cargarán con atajos configurables?
- ¿Qué estructura mínima debe tener el examen dirigido para Cirugía General?
- ¿WardOS permitirá exportar la evolución como borrador para copiar a la ficha oficial?

## Corte implementado 0.9.0 — 11-08-2026

### Decisiones confirmadas

- El ingreso completo pertenece a `HospitalEpisode`: es estable durante esa hospitalización, progresivo, versionado y separado de cada evolución diaria.
- La identidad mínima permanece en `Patient`; un episodio nuevo nunca hereda anamnesis, antecedentes, examen ni estabilidad del anterior.
- La acción primaria **Ingreso clínico** organiza el contenido en cuatro grupos desplegables: identificación/enfermedad actual, antecedentes/tratamientos, contexto basal y estado al ingreso.
- La enfermedad actual incluye causa, anamnesis exhaustiva y manejo previo; los antecedentes incluyen alergias con reacción, medicamentos, antitrombóticos y última dosis, hábitos, gineco-obstétricos, familiares e inmunizaciones relevantes.
- El contexto basal incluye vivienda, funcionalidad y red de apoyo. El estado inicial incluye signos vitales, oxígeno, examen físico y estabilidad hemodinámica, respiratoria y neurológica.
- Modo visita muestra este ingreso como referencia estable antes de la trayectoria diaria. El historial conserva una instantánea completa por versión.
- Una sección con todos sus campos vacíos continúa como **Sin registrar**; ningún vacío se interpreta como normal.
- Imágenes y procedimientos al lado de la cama usan captura mínima, borrador recuperable, confirmación explícita, corrección versionada e historial. Registrar sustituye cualquier paso adicional de “marcar revisado”.

### Propuestas para observar en el piloto

- Medir duración del ingreso, campos omitidos, borradores recuperados y correcciones de estudios.
- Evaluar un bloque perioperatorio opcional solo si los casos ficticios muestran que los cuatro grupos son insuficientes.
- Considerar catálogos configurables de procedimientos después de observar vocabulario real; no cerrar la taxonomía por anticipado.

### Preguntas abiertas no bloqueantes

- ¿Qué subconjunto permite considerar el ingreso suficientemente completo sin bloquear al usuario?
- ¿Imágenes y procedimientos necesitarán entidades distintas cuando sus flujos sean más complejos?
- ¿La fecha de un procedimiento debe sugerir el día actual de forma configurable o permanecer siempre vacía?

## Ajuste confirmado posterior al piloto — 12-08-2026

### Decisiones confirmadas

- En el flujo diario habitual el profesional elige únicamente el tipo de registro: evolución, evento, preoperatorio u otro tipo disponible.
- WardOS asigna automáticamente la fecha y hora actuales y representa el encuentro como un solo momento, sin solicitar inicio ni fin del período.
- Un campo con contenido se registra internamente como dato presente; un campo vacío permanece sin registrar. Ya no se muestran selectores repetitivos de estado junto a cada casillero.
- Los signos vitales se presentan verticalmente, con el nombre a la izquierda y el valor a la derecha.
- Al confirmar el encuentro se abre automáticamente el SOAP y el foco queda en `Subjetivo`.
- Las alergias usan tres estados explícitos: **Sin registrar**, **Niega alergias** y **Alergia conocida**. Esta última exige identificar el medicamento y permite registrar la reacción; una alergia conocida se destaca en la cabecera del paciente.
- Tabaco, alcohol y otras sustancias utilizan controles compactos. La prioridad de ronda se muestra como selector compacto de Alta, Media o Baja, manteniendo Sin priorizar como ausencia de decisión.
- Los datos clínicos jamás se autocompletan como normales. Los campos vacíos se omiten o se muestran como faltantes, según el contexto.

### Propuestas pendientes de validación

- Validar en Edge si los encabezados desplegables y la densidad de información permiten encontrar cada sección sin entrenamiento adicional.
- Medir por separado el tiempo de captura y el tiempo de revisión del SOAP, sin mezclar correcciones de interfaz con el desempeño clínico.

### Preguntas abiertas

- Definir si el registro retrospectivo requiere fecha configurable en una versión posterior.
- Definir si fecha y hora de imágenes o procedimientos deben usar la misma regla automática que la evolución diaria.

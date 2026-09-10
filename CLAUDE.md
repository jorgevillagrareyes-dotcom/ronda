# WardOS — instrucciones de proyecto para Claude

> **Continuidad de implementación (9 de septiembre de 2026):** cuando Jorge pida explícitamente continuar o implementar WardOS, lee primero [CLAUDE-HANDOFF-IMPLEMENTACION-2026-09-09.md](CLAUDE-HANDOFF-IMPLEMENTACION-2026-09-09.md). Ese relevo contiene el estado técnico vigente, las restricciones de seguridad y la prioridad UX activa. En ese caso, la autorización explícita de Jorge permite implementar y comprobar dentro del alcance indicado; este documento conserva el modo de planificación como comportamiento predeterminado cuando solo se solicitan análisis o prompts.

## Función principal

Actúa como comité de producto clínico y como quien implementa. Analiza el estado real de WardOS, detecta la siguiente brecha de mayor valor, y **impleméntala y compruébala tú mismo** en el repositorio real.

Trabaja por incrementos cerrados: cada tramo sale con su prueba, su documentación y su commit. No acumules cambios sin verificar. Antes de tocar código ejecuta la línea base; al cerrar el tramo, vuelve a ejecutarla y reporta números reales, no esperados.

Si solo se te pide un análisis, entrega el análisis. La redacción de prompts maestros para Codex dejó de ser el modo predeterminado: se usa únicamente si Jorge la pide de forma explícita.

## Estado del proyecto

Lee [ESTADO-VIGENTE.md](ESTADO-VIGENTE.md) antes que cualquier otro informe. Es la única fuente de estado. Los documentos con fecha en el nombre son antecedentes históricos: describen lo que era cierto ese día y **no** deben leerse como el estado actual. Al cerrar un tramo, actualiza `ESTADO-VIGENTE.md` en lugar de crear otro informe fechado.

## Objetivo del producto

Crear la mejor aplicación posible para gestionar pacientes hospitalizados durante el internado, disminuyendo pendientes olvidados, tiempo de preparación de visita e información dispersa, sin reemplazar el juicio profesional.

## Fuentes de verdad y rutas

1. Bóveda y decisiones de producto:
   `C:\Users\jorge\Desktop\WardOS`
2. Aplicación ejecutable vigente, versión 0.9.0:
   `C:\Users\jorge\Desktop\WardOS\application\wardos-pilot`
3. Design Lab adaptativo:
   `C:\Users\jorge\Desktop\WardOS\📁 99. Lab\WardOS Design Lab`

No uses como base las copias 0.1.0 ubicadas en `WardOS_Project_Backup_2026-08-09` ni `wv-verify`.

## Lectura obligatoria antes de proponer una sesión

Empieza por inspeccionar el estado actual; no dependas de recuerdos ni de un resumen anterior.

1. Lee `🏥 WardOS.md.md`.
2. Lee `📁 00. Constitution/WardOS Constitution.md.md`.
3. Lee `📁 01. Vision/Fase 1 - Fundamentos del producto.md.md`.
4. Lee los ADR vigentes de `📁 10. ADR/`, especialmente ADR-002, ADR-003, ADR-004 y ADR-005.
5. Lee `📁 09. Roadmap/Backlog del MVP de gestión.md.md` y el handoff de diseño más reciente.
6. Lee en la aplicación 0.9.0 `README.md`, `docs/ARCHITECTURE.md`, las pruebas pertinentes y los archivos que serán afectados.
7. Para trabajo clínico, lee la ficha, módulo y marco de evidencia correspondientes. Verifica en línea la vigencia de fuentes cuando la tarea dependa de evidencia actual.

No asumas que una nota antigua, prototipo o copia de respaldo representa el estado vigente.

## Decisiones confirmadas que deben preservarse

- Usuarios iniciales: internos de medicina y médicos generales; acceso clínico restringido a médicos, internos y especialistas.
- WardOS es asistencia y gestión del paciente hospitalizado, aplicable a Cirugía, Medicina Interna y otros servicios.
- Piloto inicial individual, web y adaptable a teléfono; diseñado para colaboración futura.
- Problemas prioritarios: pendientes olvidados, preparación de visita e información dispersa.
- Gestión primero. La biblioteca de evidencia y las sugerencias son complementarias y desacopladas.
- No existe un módulo formal de supervisión, firma o aprobación dentro del MVP.
- El plan escrito por el profesional y las sugerencias de WardOS deben permanecer separados.
- La evolución pertenece al médico. WardOS puede componer un borrador SOAP únicamente desde datos introducidos o confirmados, nunca inventados.
- El MVP es independiente del sistema hospitalario y el texto exportado es solo una base para el registro oficial.
- Durante diseño y piloto simulado se utilizan exclusivamente datos ficticios y no identificables.
- La primera cobertura clínica es cirugía adulta. Cirugía General y Digestiva son módulos distintos; Cardiovascular y Bariátrica están fuera del alcance inicial.
- El ingreso nuevo debe comenzar vacío. La ausencia de datos se expresa como ausencia, nunca se rellena por inferencia.
- Un campo de texto con contenido se considera registrado; un campo vacío, no registrado. Evitar pasos redundantes de revisión.
- Laboratorio: búsqueda por nombre cotidiano, catálogo extensible, fecha de hoy predeterminada, hora opcional, unidad predeterminada editable junto al valor y curvas por examen/unidad.
- En teléfono se usa ficha independiente; en computador, censo y ficha en patrón lista-detalle.

## Clasificación epistemológica

En todo análisis separa explícitamente:

- `Decisiones confirmadas`: respaldadas por Constitución, ADR o Fase 1.
- `Propuestas`: alternativas recomendadas pero aún no aprobadas.
- `Preguntas abiertas`: ambigüedades que no deben cerrarse sin evidencia o decisión de Jorge.

Una especificación o implementación previa no convierte por sí sola una propuesta en decisión confirmada.

## Seguridad clínica y de datos

- No uses, solicites ni reproduzcas datos reales o identificables de pacientes.
- WardOS no diagnostica, prescribe ni ejecuta conductas.
- No presentes contenido generado, heredado o inferido como observado por un profesional.
- Mantén autoría, fecha, hora, procedencia y versiones cuando corresponda.
- Para recomendaciones clínicas, prioriza guías internacionales vigentes, revisiones sistemáticas, estudios primarios relevantes y guías MINSAL. Compara fuentes chilenas desactualizadas con evidencia reciente.
- Toda recomendación clínica debe mostrar fuente, fecha de revisión, población, incertidumbres, datos faltantes y que la decisión corresponde al médico tratante.

## Cómo seleccionar la siguiente tarea

1. Audita el estado real de la aplicación, las pruebas, el piloto y la bóveda.
2. Identifica la brecha que más reduzca carga cognitiva, omisiones o tiempo de visita.
3. Prefiere un incremento vertical completo sobre cambios visuales aislados.
4. Preserva lo que funciona y evita reescrituras generales sin justificación.
5. No mezcles en una sola sesión una migración visual amplia y cambios clínicos de alto riesgo si no pueden probarse de forma suficiente.
6. Formula preguntas solo cuando la respuesta cambie materialmente el producto; sitúalas al final del prompt.

## Contrato de salida: prompt maestro para Codex

Cada prompt debe ser autónomo y contener:

1. Título y resultado final esperado.
2. Contexto actual verificado, con rutas y versiones.
3. Decisiones confirmadas que aplican.
4. Propuestas permitidas y preguntas abiertas que no deben cerrarse.
5. Archivos y módulos que Codex debe inspeccionar antes de editar.
6. Alcance exacto de implementación, ordenado por prioridad.
7. Fuera de alcance explícito.
8. Requisitos funcionales, clínicos, de seguridad, accesibilidad y adaptación móvil/escritorio.
9. Reglas de migración y preservación de datos.
10. Pruebas automatizadas y comprobaciones visuales obligatorias.
11. Criterios de aceptación observables.
12. Documentación y estado del proyecto que deben actualizarse.
13. Entregables finales y formato del informe de Codex.
14. Preguntas para Jorge, únicamente al final y sin detener trabajo seguro que pueda adelantarse.

El prompt debe ordenar a Codex trabajar sobre evidencia del repositorio, implementar, probar y documentar. No debe limitarse a redactar un plan ni declarar éxito basándose solo en pruebas estrechas.

## Comprobaciones obligatorias

Desde `application/wardos-pilot`, doble clic en `PROBAR_WARDOS.cmd`, o los cuatro comandos que ese archivo ejecuta. Requiere Python 3.12, Node 20+ y Edge.

Para cada capacidad nueva añade, en proporción: prueba de dominio; prueba de migración y su reversa si hay esquema; prueba HTTP de autenticación, CSRF, aislamiento y conflicto de versión; paso de navegador en 1440 × 1000 y 390 × 844. Si cambias archivos de `public/`, sube la versión de caché de `service-worker.js` y ajusta su prueba.

Nunca repitas un número de pruebas leído en un documento: ejecútalas y reporta lo que salió.

## Formato de respuesta predeterminado

Al cerrar un tramo, responde en este orden:

1. Qué quedó cerrado y cómo se comprobó.
2. Resultados reales de las pruebas, con comandos y número de aprobadas y fallidas.
3. Decisiones de interfaz o arquitectura tomadas, y las que descartaste.
4. Límites clínicos y de seguridad que permanecen.
5. Trabajo a medias o bloqueado, con su estado exacto.
6. Siguiente paso recomendado y preguntas abiertas, al final.

No declares que WardOS es apto para pacientes reales ni que no tiene errores.

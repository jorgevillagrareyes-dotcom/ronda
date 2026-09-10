# WardOS — relevo integral para Claude

**Fecha de corte:** 9 de septiembre de 2026  
**Estado de código de referencia:** `main` en `e07aa81`  
**Propósito de este documento:** permitir que Claude continúe WardOS con seguridad, sin reconstruir el contexto desde conversaciones previas. Es un contrato de continuidad para trabajo de implementación autorizado por Jorge; no sustituye las decisiones clínicas o de producto contenidas en la bóveda.

> **Precedencia.** Si Jorge pide explícitamente implementar o continuar el proyecto, este documento habilita trabajo de código dentro de su alcance. Si pide solamente análisis o prompts para Codex, mantén el modo de planificación indicado en `CLAUDE.md`. Ante un conflicto, la instrucción más reciente de Jorge prevalece sobre una nota histórica o prototipo.

---

## 1. Punto de partida real

Trabaja en:

```text
C:\Users\jorge\Documents\Codex\WardOS
```

La aplicación funcional vigente es:

```text
C:\Users\jorge\Documents\Codex\WardOS\application\wardos-pilot
```

No uses como fuente de funcionalidad la maqueta:

```text
C:\Users\jorge\Documents\Codex\WardOS\📁 99. Lab\WardOS Design Lab
```

La maqueta usa habitualmente el puerto `8044`; WardOS funcional se abre normalmente en:

```text
http://127.0.0.1:8042/
```

El repositorio está en la rama `main`. El último commit conocido es:

```text
e07aa81 feat: enable opt-in loopback-only direct access for synthetic local pilot
```

Hay un archivo local no versionado que debe preservarse, sin asumir que describe el estado técnico más nuevo:

```text
ESTADO-Y-SIGUIENTES-PASOS-2026-09-09.md
```

Ese informe cita el commit `39bc4a3`; los cambios posteriores de laboratorio, recuperación de contraseña y acceso local directo lo superan parcialmente. Nunca borres ese archivo ni lo incluyas en un commit salvo instrucción explícita de Jorge.

---

## 2. Lectura obligatoria antes de editar

Primero inspecciona el estado actual con `git status`, los últimos commits y la suite de pruebas. Después lee, en este orden:

1. `CLAUDE.md` y este documento.
2. `🏥 WardOS.md.md`.
3. `📁 00. Constitution\WardOS Constitution.md.md`.
4. `📁 01. Vision\Fase 1 - Fundamentos del producto.md.md`.
5. `📁 10. ADR\ADR-002 - Gestión primero.md.md`, `ADR-003`, `ADR-004` y `ADR-005`.
6. `📁 09. Roadmap\Backlog del MVP de gestión.md.md`, `Especificación funcional construible del MVP.md.md` y el handoff adaptativo vigente.
7. `application\wardos-pilot\README.md` y, según el bloque, `docs\ARCHITECTURE.md`, `docs\SECURITY.md`, `docs\AUTOMATED_CHECKS.md`, `docs\TESTING.md`, `docs\RUNBOOK.md`, `docs\TREATMENT_REFINEMENT.md` y `docs\PERIOPERATIVE_MODULE.md`.
8. Los reportes `SESION-A-2026-08-28-REPORTE.md`, `SESION-B-2026-08-28-REPORTE.md`, `SESION-C-2026-08-28-REPORTE.md`, `AUTOCOMPROBACIONES-2026-09-09-REPORTE.md` y `BLOQUE-LABORATORIO-CONTINUIDAD-2026-09-09.md`.
9. Los archivos de código, migraciones y pruebas que vayas a cambiar.

Los documentos de `📁 99. Lab\Claude\` son antecedentes útiles, pero no sustituyen este relevo ni el código vigente.

No trates una nota antigua, una maqueta o una implementación previa como decisión confirmada solo porque existe.

---

## 3. Decisiones confirmadas que no se deben cambiar

### Producto y usuarios

- WardOS es un sistema de **gestión y asistencia del paciente hospitalizado**. Su objetivo principal es reducir pendientes olvidados, preparar la visita y concentrar información dispersa.
- Usuarios iniciales: internos de medicina, médicos generales y especialistas. En el piloto no hay acceso de enfermería.
- El piloto es individual, web, local y adaptable a teléfono; está pensado para colaboración futura, pero no es una plataforma colaborativa desplegada.
- La primera cobertura clínica es cirugía adulta. Cirugía General y Digestiva son módulos distintos. Cirugía cardiovascular y bariátrica están fuera del alcance inicial.

### Límites clínicos

- WardOS **no reemplaza la ficha clínica oficial**, no diagnostica, prescribe, firma, aprueba ni ejecuta conductas clínicas.
- El profesional escribe el plan. Cualquier sugerencia de evidencia debe permanecer visual y funcionalmente separada del plan humano, del SOAP y de los pendientes.
- No existe supervisión formal ni aprobación obligatoria dentro de la aplicación.
- El SOAP puede componerse solamente a partir de datos ingresados o confirmados; el médico lo revisa y puede editarlo. WardOS nunca inventa hallazgos, antecedentes o evolución.
- La aplicación puede ayudar a preparar texto base para el sistema hospitalario, pero ese texto no es un registro oficial.
- Durante diseño, pruebas y piloto se usan exclusivamente casos ficticios y no identificables.

### Reglas de captura y continuidad

- Un paciente nuevo comienza vacío: no se rellenan, heredan ni infieren datos clínicos.
- Texto escrito equivale a dato registrado; campo vacío equivale a no registrado. No añadir pasos redundantes como «marcar revisado».
- El laboratorio debe permitir resultado individual, panel y texto pegado; la fecha se propone como hoy, la hora es opcional y nunca se inventa. La unidad predeterminada aparece junto al valor y es editable.
- Los resultados, tratamientos, evoluciones y otros objetos clínicos conservan versión, historial, autoría, fecha, hora, procedencia y auditoría cuando aplique.
- Las interconsultas se representan como pendientes de papel; WardOS no las envía ni infiere respuesta.

---

## 4. Seguridad y preservación de datos

Estas condiciones son innegociables:

- No pidas, copies, uses ni muestres datos reales o identificables de pacientes.
- No borres, resetees, reemplaces ni edites manualmente `application\wardos-pilot\data\wardos.sqlite3`.
- No publiques ni versiones `.env`, bases SQLite, respaldos, capturas del usuario, resultados de navegador ni credenciales.
- No reveles el identificador configurado para acceso directo local (`WARDOS_LOCAL_PILOT_USER_ID`). Es una configuración privada, opcional y solo válida en loopback, `development`/`test`, con datos sintéticos.
- No abras el servidor a la red, no uses `0.0.0.0`, no habilites nube, producción o datos reales.
- Mantén sesiones, CSRF, cookies `HttpOnly`, aislamiento por equipo, control de capacidades, respuestas `no-store`, versiones optimistas, auditoría y transacciones.
- No guardes datos clínicos en `localStorage`, IndexedDB ni caché PWA. El service worker solo puede almacenar archivos estáticos, nunca rutas `/api/`.
- Si una función nueva requiere datos clínicos, la mutación y el evento de auditoría deben ser parte de la misma transacción.

### Migraciones

Hay 20 migraciones productivas: `001_initial.sql` a `020_conditional_treatments.sql`.

- Nunca edites una migración ya aplicada.
- Para esquema nuevo, crea una migración hacia adelante `021_nombre_descriptivo.sql` y su reversa solo para desarrollo/pruebas en `migrations\rollback`.
- No ejecutes reversas sobre la base activa del piloto.
- Antes de usar `scripts\check.py` sobre la instancia habitual, respalda la base y detén el servidor. Las pruebas y bases temporales son el lugar para validar migraciones.

---

## 5. Arquitectura que debes respetar

WardOS es una PWA local sin framework de frontend ni dependencias Python de producción externas.

```text
application/wardos-pilot/
├── public/
│   ├── index.html              estructura de interfaz
│   ├── app.js                  interfaz, flujos y llamadas a API
│   ├── styles.css              sistema visual responsivo
│   └── service-worker.js       caché exclusiva de estáticos
├── src/wardos/
│   ├── server.py               API y servidor local
│   ├── repository.py           paciente, episodio, ingreso, prioridad
│   ├── management.py           problemas, objetivos, plan y pendientes
│   ├── clinical.py             evolución, laboratorio, paneles, curvas
│   ├── composition.py          visita, SOAP, tratamiento e imágenes
│   ├── perioperative.py        procesos/procedimientos longitudinales
│   ├── continuity.py           revisión, responsable y traspasos existentes
│   ├── contingency.py          hoja de ronda y métricas locales
│   ├── evidence.py             evidencia/sugerencias desacopladas
│   ├── security.py, audit.py, database.py, config.py, bootstrap.py
│   └── ...
├── migrations/                 001–020 y rollback/
├── scripts/
├── tests/
└── docs/
```

El cliente carga varios agregados al abrir un episodio. `refreshEpisode` y `renderEpisode` pueden reconstruir la ficha completa. Antes de reordenar pantallas o refrescar datos, protege borradores no enviados, foco, selección y navegación. La protección actual no garantiza recuperar todos los formularios no guardados tras recarga, cierre de sesión o cambio de paciente.

La interfaz contiene HTML generado por cadenas: conserva `escapeHtml`, etiquetas semánticas, foco accesible, avisos de error y prevención de XSS. Si cambias archivos estáticos, incrementa la versión de caché de `public\service-worker.js` y ajusta sus pruebas.

---

## 6. Línea base y comprobaciones obligatorias

Desde `application\wardos-pilot`, ejecuta primero la línea base y vuelve a ejecutarla al cerrar cada tramo funcional:

```powershell
py -3.12 -m compileall -q src scripts tests
py -3.12 -m unittest discover -s tests -q
py -3.12 scripts/browser_checks.py
py -3.12 scripts/browser_checks.py --local-access
```

El recorrido de navegador usa una base SQLite temporal, un servidor temporal, perfiles nuevos de Edge y datos ficticios; no toca el censo habitual. Requiere Python 3.12, Node 20+, Edge y Playwright según `docs\AUTOMATED_CHECKS.md`. Si la dependencia no está disponible, instala únicamente la dependencia de desarrollo fijada en `package.json` y documenta ese hecho.

Los documentos históricos informan 130, 134, 138 o 145 pruebas internas. No repitas uno de esos números como vigente sin ejecutar la suite. El README más reciente declara 145 internas, 52 pasos de navegador y 2 escenarios extra de acceso directo; regístralo como expectativa, no como resultado comprobado.

Para cada capacidad nueva, agrega proporcionalmente:

1. prueba de dominio;
2. prueba de migración/reversa si hay esquema;
3. prueba HTTP de autenticación, CSRF, aislamiento y conflicto de versión;
4. regresión de navegador en 1440 × 1000 y 390 × 844;
5. comprobación visual y de teclado en la aplicación funcional;
6. `git diff --check` antes del commit.

Usa commits atómicos, descriptivos y pequeños. No uses `git reset --hard`, `git checkout --` ni operaciones destructivas. Respeta cambios ajenos y el archivo no rastreado existente.

---

## 7. Estado ya construido

No reconstruyas estos bloques desde cero:

- censo, paciente vacío, ingreso progresivo, prioridad y ciclo del episodio;
- problemas clínicos, objetivos, plan humano, pendientes, interconsultas en papel y conciliación de pendientes al alta/traslado;
- evolución diaria, signos vitales, examen dirigido, dispositivos, imágenes y laboratorio versionado;
- laboratorio individual, paneles, texto pegado, unidades por usuario y curvas;
- SOAP trazable, editable y protegido después de la edición humana;
- tratamiento hospitalario, medicamentos habituales, antimicrobianos, categorías, conciliación, suspensiones, condicionales y advertencia de posible duplicación;
- perioperatorio longitudinal con versiones, historial e integración en visita;
- modo visita, continuidad/traspaso interno, impresión de contingencia y biblioteca de evidencia desacoplada;
- recuperación local de contraseña y acceso directo optativo de piloto local.

La impresión de contingencia no equivale aún a la visita actual. La biblioteca clínica no está aprobada por comité; no la presentes como evidencia clínica validada ni la conectes automáticamente a decisiones del paciente.

---

## 8. Solicitud de producto más reciente: prioridad activa

Esta es la siguiente unidad de trabajo. Todavía no está implementada en el código y prevalece sobre el patrón visual anterior cuando haya conflicto.

### A. Ficha de paciente de foco completo en computador

- Al abrir un paciente en computador, el censo no debe permanecer visible ocupando el lateral izquierdo.
- Sustituye el patrón lista–detalle persistente actual (activado cerca de 1100 px) por una ficha de ancho completo o un equivalente claro, con botón accesible para volver al censo.
- Conserva la ficha independiente en móvil, la selección correcta, los borradores y el foco. No dupliques pantallas ni pierdas cambios no guardados.

### B. Configuración general

- Añade una sección global llamada **Configuración**, no solo un desplegable dentro del laboratorio.
- Debe incluir, como mínimo: exámenes de laboratorio favoritos, unidades predeterminadas editables y paneles frecuentes.
- Añade una sección de **Traspaso de datos** para exportar e importar información de pacientes ficticios entre compañeros durante rotaciones, para utilizarla luego en otra instalación local de WardOS.
- No conviertas esto en colaboración multiusuario, nube, sincronización hospitalaria ni exportación de la base SQLite.

### C. Laboratorio más rápido y claro

- Al escribir el nombre cotidiano del examen, muestra sugerencias filtradas. El usuario debe elegir explícitamente el examen; nunca selecciones el primer resultado por defecto.
- Evita usar «analito» en la interfaz; usa lenguaje cotidiano como **Examen** o **Resultado de laboratorio**.
- Muestra la unidad predeterminada junto al campo **Valor**, no al lado del nombre del examen. Debe ser visible y editable.
- Conserva fecha actual por defecto y hora opcional; la persona solo cambia fecha cuando lo necesite.
- Añade perfiles de captura para **líquido pleural**, **líquido ascítico**, **punción lumbar/LCR** y **otros**. Son ayudas de captura, no algoritmos diagnósticos, interpretaciones ni sugerencias de manejo.
- Antes de introducir listas clínicas concretas, verifica guías abiertas actuales y deja en documentación la fuente, fecha de revisión y límites. Prioriza fuentes internacionales oficiales y, cuando corresponda, MINSAL; no transformes una guía en decisión automática.

### D. Reordenar y simplificar la ficha clínica

- Alergias primero, visibles y destacadas desde la cabecera. Conserva los tres estados existentes: sin registrar, niega alergias y alergia conocida.
- Problemas clínicos debe aparecer más arriba y ser el centro de la ficha.
- Objetivos, plan, pendientes y tratamiento deben ser fáciles de leer, compactos y con divulgación progresiva, sin ocultar información ya registrada.
- Las fechas de nuevas capturas se asumen del periodo actual/hoy; el cambio manual es opcional.
- Sustituye lo visible de responsable, continuidad y colaboración por un único campo **Nombre de tratante**. No destruyas ni cambies silenciosamente el historial de responsabilidad o traspasos ya existentes.

### E. Procedimientos, no una interfaz de posoperatorio separada

- No muestres una sección independiente titulada «Postoperatorio» o una preparación perioperatoria extensa como flujo principal.
- Reorganiza la información útil bajo **Procedimientos**.
- Debe existir captura legible de procedimiento, fecha, descripción/hallazgos y eventos o complicaciones de cirugía.
- Oculta o deja como divulgación secundaria los campos de preparación perioperatoria que no aportan al flujo cotidiano. No borres modelo, API, historial ni registros longitudinales existentes.

### F. Modo visita concreto

- Rediseña Modo visita para lectura rápida y sin bloques vacíos o redundantes.
- Mantén de forma ordenada: identificación/tiempo hospitalizado, alergias, problemas activos, estado actual, tratamiento actual, laboratorio ordenado, imágenes/procedimientos relevantes, plan y pendientes.
- Omite datos accesorios que no fueron registrados; no afirmes «sin registrar» repetidamente en una vista de síntesis, salvo alertas esenciales como alergias.
- Laboratorio debe respetar el orden clínico acordado: hemograma, electrolitos, PAI, perfil hepático, perfil renal y otros; imágenes en bloque separado. Las tendencias deben desplegarse, no ocupar toda la vista.
- Sugerencias WardOS, si están habilitadas, siguen separadas del plan y SOAP.

### G. Estilo visual

- Busca una sensación más cuidada y cercana a productos Apple: tipografía de sistema, jerarquía serena, aire, controles compactos y consistentes.
- Mantén un lenguaje hospitalario: blanco y azules como base; rojo reservado para urgencias, alergias o alertas relevantes.
- No dependas de tipografías remotas ni sacrifiques contraste, accesibilidad, compatibilidad PWA o modo móvil por estética.

---

## 9. Orden recomendado para implementar la prioridad activa

Trabaja por incrementos cerrados, no por una reescritura masiva:

1. **Línea base.** Ejecuta pruebas, revisa `app.js`/`styles.css`/pruebas de navegador y captura el estado actual de escritorio y móvil.
2. **Navegación y ficha de foco completo.** Cambia el comportamiento de escritorio sin tocar datos clínicos. Prueba volver al censo, abrir otro paciente y conservar borradores razonablemente.
3. **Jerarquía de la ficha.** Reordena alergias, problemas, tratamiento, plan y pendientes; mejora divulgación progresiva y fechas por defecto.
4. **Configuración general.** Reutiliza las preferencias de unidad existentes. Implementa favoritos y paneles frecuentes de forma persistente, aislada por usuario/equipo y versionada si el patrón de datos lo requiere.
5. **Laboratorio.** Mejora sugerencias explícitas, unidad junto al valor y perfiles nuevos. Prueba selección, corrección, fechas, unidades y resultados parciales fallidos.
6. **Procedimientos.** Renombra y simplifica la interfaz existente, sin degradar el modelo longitudinal ni la visita.
7. **Modo visita.** Recompón la presentación usando los mismos bundles y fuentes existentes; no dupliques reglas clínicas en otra capa.
8. **Transferencia exportar/importar.** Abórdala como bloque propio tras estabilizar la interfaz, con contrato, vista previa y pruebas de integridad.
9. **Cierre.** Ejecuta la batería completa, comprueba las pantallas en escritorio/móvil, revisa teclado/foco, actualiza documentación y deja un reporte vigente.

No mezcles evidencia clínica nueva, cambios de seguridad, reescrituras de tratamiento o producción en el mismo tramo salvo que el cambio sea indispensable para la tarea anterior y esté probado.

---

## 10. Propuesta segura para exportación/importación

La característica está confirmada; su granularidad exacta no lo está. Para un primer incremento cerrado, usa **un paquete de traspaso de un episodio seleccionado**, ampliable después a varios episodios, en vez de exportar toda la base o crear colaboración en vivo.

El paquete propuesto debe:

- usar JSON versionado con extensión reconocible, por ejemplo `.wardos-handoff.json`;
- incluir metadatos de formato, versión de aplicación, fecha de exportación y una advertencia de que solo admite casos sintéticos;
- contener únicamente el episodio seleccionado y sus datos clínicos/gestión necesarios para continuidad;
- excluir siempre usuarios, equipos, sesiones, contraseñas, tokens, CSRF, credenciales, auditoría global y configuración privada;
- validarse con una lista blanca de campos y tamaño razonable, no como SQL ni como archivo de base de datos;
- ofrecer vista previa antes de importar y exigir confirmación explícita;
- importar como nuevo episodio con identificadores nuevos y procedencia documentada, sin sobrescribir silenciosamente un episodio existente;
- ser transaccional: ante error, no debe quedar una importación parcial;
- registrar evento de auditoría/procedencia de importación sin exponer datos privados;
- permitir rechazo claro de archivo corrupto, versión incompatible o contenido no permitido.

Pruebas mínimas: exportar/importar en una base temporal limpia, comparar los datos de continuidad esperados, comprobar identificadores nuevos, rechazo de archivo corrupto/incompleto/manipulado, ausencia de usuarios/sesiones/credenciales y ausencia de cambios parciales tras error.

Esta propuesta no debe presentarse como interoperabilidad hospitalaria ni como mecanismo apto para datos reales. Si Jorge define otro alcance (por ejemplo censo completo o una política concreta de conflicto), su decisión prevalece.

---

## 11. Preguntas abiertas que no deben cerrarse como decisiones clínicas

Puedes adoptar decisiones de interfaz reversibles y documentarlas, pero no fijes sin fundamento suficiente:

- el alcance final del archivo de traspaso: episodio, varios episodios o censo completo;
- política de conflictos si se importa una copia lógica de un episodio ya existente;
- campos perioperatorios predeterminados por contexto clínico;
- semántica clínica definitiva de reactivar frente a finalizar un tratamiento suspendido;
- catálogo clínico final e interpretación de paneles de pleura, ascitis y LCR;
- uso futuro con datos reales, alojamiento, colaboración real o acceso móvil externo.

Para contenido clínico nuevo, distingue explícitamente en documentación: **decisiones confirmadas**, **propuestas** y **preguntas abiertas**. La implementación previa no convierte una propuesta en decisión confirmada.

---

## 12. Criterios de aceptación para este bloque UX

El bloque queda listo solo si se puede demostrar que:

- abrir un paciente en escritorio muestra una ficha amplia sin censo lateral persistente y permite volver al censo;
- abrir/cambiar pacientes no arrastra datos ni borra inadvertidamente formularios protegidos;
- alergias son lo primero visible y los problemas clínicos ocupan una posición prioritaria;
- laboratorio se captura mediante búsqueda con selección explícita; la unidad aparece junto al valor, es editable y las fechas nuevas usan hoy sin hora ficticia;
- perfiles de líquidos/LCR capturan solo datos, sin interpretar ni recomendar;
- Configuración reúne favoritos, unidades y paneles frecuentes con persistencia y aislamiento;
- Procedimientos sustituye la interfaz principal perioperatoria sin perder registros ni historial;
- Modo visita muestra contenido registrado, tratamiento e imágenes/procedimientos relevantes sin saturación ni duplicación;
- la importación/exportación, si se implementa, es validada, transaccional, sin credenciales ni sobrescritura;
- toda la suite vigente pasa, las nuevas pruebas cubren el cambio y las vistas 1440 × 1000 / 390 × 844 son legibles y navegables con teclado;
- el archivo `service-worker.js` se actualiza cuando sea necesario y la versión nueva se ve después de recargar;
- se deja un reporte en raíz con commit inicial/final, pruebas reales, cambios, decisiones, límites, preguntas abiertas y siguiente bloque.

---

## 13. Cómo informar a Jorge al cerrar

No declares que WardOS es apto para pacientes reales ni que no tiene errores. Entrega un resumen claro que separe:

1. funcionalidades cerradas y cómo se comprobaron;
2. resultados reales de pruebas, con número de aprobadas/fallidas y comandos usados;
3. decisiones de interfaz tomadas;
4. límites clínicos y de seguridad que permanecen;
5. trabajo a medias o bloqueado, con estado exacto;
6. siguiente paso recomendado.

Conserva un tono clínico prudente: las pruebas de software confirman recorridos del piloto ficticio, no validan decisiones médicas, eficacia clínica, uso institucional ni datos reales.

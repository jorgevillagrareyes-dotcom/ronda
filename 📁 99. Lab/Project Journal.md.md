# Project Journal

## 07 Agosto 2026

Hoy comenzó oficialmente el diseño de WardOS.

La idea nació a partir de la necesidad de organizar el trabajo diario durante el internado de medicina.

El objetivo inicial era crear un sistema para gestionar pacientes y escribir evoluciones.

Durante las primeras sesiones de diseño se identificó que el verdadero problema no era escribir evoluciones, sino reconstruir rápidamente el contexto clínico de cada paciente.

A partir de ese momento el proyecto evolucionó hacia el desarrollo de un Clinical Copilot.

## 09 Agosto 2026 — I1 técnico y expansión clínica hepatobiliar

### Alcance de la sesión

Se trabajó de forma autónoma y exclusivamente con datos ficticios en dos frentes coordinados:

1. **Frente de gestión:** construir el núcleo técnico de I1 — censo, ciclo de vida del episodio e ingreso progresivo desde cero.
2. **Frente clínico:** convertir la ficha de cáncer de vía biliar hospitalizado desde un esqueleto de cuatro líneas en una unidad documental integral y trazable.

La bóveda viva `WardOS` se mantuvo como fuente de verdad. La aplicación activa se trabajó en el entregable `outputs/wardos-pilot`; la copia extraída de respaldo no se trató como fuente autoritativa.

### Comprobaciones de integridad iniciales

- Se verificó `MANIFEST_SHA256.txt`: **208 archivos comprobados, 0 fallos**.
- La base SQLite inicial aprobó `PRAGMA integrity_check`.
- Antes de migrar la base ficticia activa se creó `data/wardos-pre-i1-20260809.sqlite3` mediante la API de respaldo de SQLite y se comprobó su integridad: `ok`.
- La migración activa pasó de una a dos versiones y la base posterior conservó integridad `ok`.

### Decisiones confirmadas aplicadas

- Un episodio nuevo comienza en `DRAFT`; no se presume activo.
- La vía clínica es opcional al crear el episodio.
- Ningún formulario nuevo contiene antecedentes, hallazgos, laboratorios o tratamientos predeterminados.
- La ausencia se representa de forma explícita como `MISSING`, `NOT_EVALUATED`, `NOT_APPLICABLE` o `UNKNOWN`; `RECORDED` exige un dato confirmado.
- El agregado paciente-episodio usa versión optimista. Una versión obsoleta produce conflicto y no sobrescribe contenido.
- Cada mutación crea auditoría en la misma transacción y las correcciones generan revisiones inmutables.
- Las transiciones permitidas son explícitas; alta, traslado y cancelación conservan historial y nunca eliminan trabajo clínico.
- Las capacidades y la membresía de equipo se comprueban tanto en lectura como en escritura.
- Se mantiene el piloto individual, pero los contratos de aislamiento y capacidad preparan una colaboración posterior.
- WardOS no tendrá un módulo de supervisión ni un flujo interno de aprobación de conductas. El médico escribe su plan; las sugerencias, cuando existan, se presentan aparte como propuestas auditables.
- La aparente indicación de supervisión en ADR-001 se considera superada por ADR-003. No se modificó retrospectivamente el ADR aceptado.

### Implementación técnica realizada

- Migración reversible de desarrollo `002_i1_episode_lifecycle.sql` y reversión de prueba correspondiente.
- Tablas de revisiones del episodio, ingreso progresivo y transiciones de estado.
- Versión optimista del episodio y de la prioridad personal.
- Repositorio con creación vacía, corrección progresiva, historial, transición, filtros y aislamiento.
- API de censo filtrable, detalle, corrección, historial, transición y prioridad.
- Autorización por capacidades `episode:read`, `episode:create`, `episode:update`, `priority:update:self` y `audit:read:team`.
- Interfaz con filtros, estados de ausencia, formulario de ingreso progresivo, historial, transiciones y manejo visible de conflictos.
- Actualización de versión del piloto a `0.2.0` y de la documentación de arquitectura y pruebas.

### Contratos temporales y propuestas técnicas

- I1 detecta de forma compatible una futura tabla `clinical_tasks`. Si I2 la implementa, debe conservar al menos episodio, equipo y estado para contar trabajo no terminal.
- Si existe trabajo abierto, traslado/alta/cancelación deben exigir acción de reconciliación y nota. El contenido se conserva.
- La reversión de la migración I1 es solo para bases descartables con datos ficticios; no es un mecanismo válido de rollback clínico.
- Se propone mantener `DISCHARGED` y `CANCELLED` como terminales. Una reapertura futura necesita una decisión de dominio independiente, no una transición improvisada.

### Pruebas y resultados

- Suite inicial observada: **16 pruebas aprobadas**.
- Suite ampliada: **27 pruebas aprobadas**. Primera ejecución en 11,827 segundos; reejecución final posterior a actualización documental y de versión en 15,120 segundos.
- Compilación Python y comprobación sintáctica de JavaScript: aprobadas.
- Migración desde cero, reversión y reaplicación sobre base temporal ficticia: aprobadas.
- Conflicto de versión, transición inválida, aislamiento entre equipos, conservación de trabajo abierto, filtros, capacidades y estados explícitos de ausencia: aprobados.
- Flujo HTTP de edición, activación, historial, filtros y conflicto: aprobado.
- Servicio local reiniciado sin el proceso antiguo; `/api/health` respondió `status: ok`, versión `0.2.0` y política `synthetic-only`.
- Comprobación HTTP final: raíz, CSS, JavaScript, manifiesto, salud y estado de configuración respondieron 200; la raíz publicada contiene búsqueda de censo e ingreso progresivo I1.
- La prueba visual automatizada no pudo iniciarse porque el componente local de conexión al navegador no arrancó. Por honestidad metodológica, la validación visual de escritorio/móvil permanece pendiente y no se declaró aprobada.

### Expansión clínica realizada

La nota [[Cáncer de vía biliar hospitalizado - Ficha clínica]] quedó ampliada a **648 líneas y 17 secciones verificadas**. Cubre:

- decisiones, propuestas y preguntas abiertas;
- mensajes contraintuitivos de evidencia;
- ingreso clínico desde cero;
- criterios Tokyo 2018 de diagnóstico y gravedad de colangitis;
- ECOG y evaluaciones complementarias;
- laboratorio, curvas, TC multifásica, RM/MRCP, tejido y perfil molecular;
- separación entre iCCA, pCCA, dCCA y cáncer vesicular;
- Bismuth-Corlette y registro TNM;
- drenaje biliar selectivo, resecabilidad y manejo por territorio;
- adyuvancia, enfermedad avanzada y cuidados paliativos concurrentes;
- prótesis, drenajes, criterios combinados de retiro, fuga biliar y falla hepática ISGLS;
- visita en cinco bloques, evolución SOAP, examen dirigido, objetivos y pendientes;
- complicaciones, señales de alarma y egreso seguro;
- siete contratos completos de propuesta WardOS separados del plan médico;
- fuentes BSG, ESMO, EASL/ILCA, ESGE, ASGE, Tokyo, ISGLS, MINSAL y Superintendencia de Salud;
- control de actualización y registro de cambios.

La ficha se rotuló deliberadamente como **“borrador clínico basado en evidencia; requiere validación local”**. No se usó la expresión “100%” ni “validada”, porque todavía falta revisión clínica independiente, evaluación metodológica y adaptación institucional.

### Preguntas abiertas conservadas

- Criterios y vocabulario definitivos para reabrir un episodio terminal.
- Contrato exacto de `clinical_tasks` en I2 y política de responsables/receptores.
- Alojamiento, identidad, base de datos y servidor definitivos antes de cualquier despliegue autorizado.
- Funcionamiento sin conexión y evolución posterior a PWA o aplicación móvil.
- Umbrales institucionales hepatobiliares, estrategia de drenaje y retiro de dispositivos.
- Periodicidad y responsables del comité externo de revisión de la biblioteca.
- Disponibilidad y cobertura chilena de biomarcadores y terapias dirigidas.

### Próximo bloque recomendado

1. Completar la validación visual/manual de I1 en escritorio y móvil con dos casos ficticios.
2. Corregir los defectos que aparezcan y cerrar accesibilidad básica.
3. Diseñar y construir I2: problemas, objetivos, plan humano y pendientes, respetando el contrato de no eliminación.
4. Continuar la expansión clínica por unidades completas, sometiendo cada ficha al estándar de 17 secciones antes de marcar su estructura documental como ampliada.

## 10 Agosto 2026 — Continuidad post-I1

### Entrada 1 — Diagnóstico prioritario sobre historia clínica y examen físico

**Conclusión:** escenario **A — vacío de alcance esperado**, no un defecto de guardado de I1.

**Evidencia revisada antes de modificar código:**

- `001_initial.sql` y `002_i1_episode_lifecycle.sql` solo modelan identidad ficticia, edad, vía y fecha de ingreso, causa de hospitalización, ubicación y estados de completitud del ingreso administrativo.
- `repository.py` crea y corrige exactamente esos campos; no contiene `ClinicalEncounter`, anamnesis ni examen físico.
- `server.py` expone censo, episodio, historial, transiciones y prioridad, pero no rutas de encuentro o examen.
- La interfaz muestra historia/trayectoria y examen físico como bloques explícitamente vacíos, no como formularios editables.
- `Plan de implementación técnica del MVP` asigna problemas/objetivos/plan a I2 y la anamnesis, signos vitales y examen físico a `ClinicalEncounter` en I3.
- El campo I1 `reasonForAdmission` sí existe de extremo a extremo y sus pruebas HTTP demuestran crear, guardar, recuperar y corregirlo.

**Interpretación:** el usuario percibe correctamente una capacidad esencial ausente, pero la causa no es un botón roto ni un campo oculto: esa capacidad todavía no fue construida. Añadir un `textarea` sin encuentro, autoría, estados de ausencia, versiones y auditoría rompería la arquitectura acordada.

**Acción de secuenciación:** no se insertará un parche de anamnesis/examen dentro de I1. Esta sesión adelanta el camino legítimo construyendo I2 —problemas, objetivos, plan humano y pendientes— y dejará visible en la interfaz qué pertenece a I2 y qué continúa pendiente para I3. Una captura mínima de `ClinicalEncounter` solo se adelantará si puede implementarse como agregado completo y probado; no se asumirá como parte de I1.

**Conflicto documental registrado:** `Centro de pendientes` todavía enumera “listos para revisión”, pero ADR-003 y el modelo vigente eliminan estados de supervisión/revisión de tareas. Ese filtro histórico no se implementará; se conservará la nota como antecedente y prevalece ADR-003.

### Entrada 2 — Validación reproducible de I1

Se añadió `scripts/validate_synthetic_flow.py`, que trabaja sobre una base efímera y no toca la base activa. El recorrido aprobado:

- creó dos pacientes completamente ficticios;
- confirmó que el segundo no heredó identidad, motivo, vía, ubicación ni información clínica del primero;
- corrigió el primer episodio con versión optimista;
- recorrió búsqueda, filtros y prioridad personal;
- ejecutó `DRAFT → ACTIVE → TRANSFER → ACTIVE → DISCHARGED`;
- creó trabajo I2 abierto y exigió reconciliación individual antes del alta;
- conservó la tarea hasta una cancelación explícita, con historial y auditoría;
- finalizó con `PRAGMA integrity_check = ok`.

Resultado reproducible: `episodesCreated=2`, `inheritanceDetected=false`, `secondEpisodeReasonState=MISSING`, cinco transiciones del episodio y tarea final conservada en estado lógico `CANCELLED`.

No se declaró cerrada la validación visual ni de accesibilidad: el flujo automatizado del navegador no pudo iniciarse por una falla local del componente de conexión. Queda pendiente probar escritorio, móvil, teclado, foco y contraste con navegador real.

### Entrada 3 — Núcleo I2 construido

El piloto avanzó a versión `0.3.0` con migración `003_i2_management.sql`. Se implementaron:

- problemas clínicos y revisiones;
- objetivos diarios y revisiones;
- plan humano con procedencia explícita y revisiones;
- tareas con responsable, ejecutor, prioridad, motivo, plazo, reevaluación, criterio de cierre, evidencia y versión;
- transiciones exactas del modelo y reapertura lógica sin eliminación física;
- dependencias sin autorreferencia, cruce de episodio ni ciclos; completar un prerequisito no completa dependientes;
- centro de pendientes con vistas abiertos, nuevos, críticos, vencidos, esperando, sin asignar, completados y todos;
- interconsulta como tarea en papel, sin equiparar entrega a recepción ni respuesta disponible a respuesta revisada;
- reconciliación itemizada al trasladar, dar de alta o cancelar: retener, transferir o cancelar cada tarea con motivo;
- separación de capacidades `management:read`, `problem:write`, `objective:write`, `plan:write`, `task:write` y `consultation:write`;
- API, interfaz web responsiva, historial y auditoría para los agregados I2;
- esqueleto de visita en cinco bloques con ausencias I3 explícitas.

Se detectó y corrigió antes de migrar la base activa un defecto transaccional: una reconciliación incompleta podía cambiar parcialmente el episodio si el error era capturado dentro de la transacción externa. La validación completa se movió antes de toda mutación, y una prueba exige rollback total.

### Entrada 4 — Decisiones temporales de I2

- `Nuevos` significa provisionalmente tareas en `DRAFT`; la definición final continúa abierta.
- “Huérfana” se aproxima por ausencia de responsable durante el piloto individual. El receptor colaborativo pertenece a I5.
- Una tarea crítica necesita confirmación explícita del mismo usuario antes de un estado terminal.
- Una sugerencia solo puede originar una tarea si existe acción humana explícita; jamás se copia silenciosamente al plan.
- El resumen de visita no inventa días de antibiótico, historia, examen ni resultados: muestra `Sin registrar` y declara que pertenecen a I3.
- El estado histórico “listo para revisión” no se implementó porque contradice ADR-003.

### Entrada 5 — Ficha clínica completada

[[Colelitiasis y colecistitis aguda - Ficha clínica]] pasó de 198 líneas/15 secciones a 509 líneas/17 secciones. Quedó rotulada como borrador basado en evidencia no validado clínicamente. La ampliación incluye:

- ingreso y resumen de visita en cinco bloques;
- criterios diagnósticos y gravedad TG18 con datos ausentes explícitos;
- laboratorio, imágenes y estratificación ASGE 2019 para coledocolitiasis;
- algoritmo WSES 2020 con contraste TG18;
- diferencia entre alto riesgo operable y paciente no apto para cirugía, incorporando CHOCOLATE;
- cirugía segura, visión crítica, imagen intraoperatoria y escalada de lesión biliar;
- antimicrobianos, control de foco y límite a prolongación posoperatoria rutinaria;
- drenajes abdominales y colecistostomía sin umbral universal inventado;
- evolución diaria, objetivos, complicaciones, alta y continuidad de pendientes;
- contrato completo de propuestas WardOS y separación del plan humano;
- comparación de MINSAL 2014 con evidencia internacional posterior;
- preguntas abiertas, control de actualización y registro de cambios.

Se corrigió una contradicción de la ficha 1.0: “aprobar” una sugerencia no es un flujo de supervisión o firma. El médico puede registrar que acepta, modifica o rechaza una propuesta, pero el plan humano solo cambia con otra acción explícita.

### Entrada 6 — Pruebas finales antes de migración activa

- Suite al inicio de esta continuidad: **27/27**.
- Suite ampliada final: **41/41** en 19,215 segundos.
- Compilación Python: aprobada.
- Sintaxis JavaScript: aprobada.
- Flujo sintético reproducible: aprobado.
- Migración I2, reversión y reaplicación en base temporal: aprobadas con integridad `ok`.
- Pruebas nuevas cubren estados, capacidades, aislamiento, conflictos, evidencia de cierre, confirmación crítica, reapertura, dependencias, duplicados, sugerencias y reconciliación atómica.

### Entrada 7 — Preguntas reales que permanecen abiertas

- Definición definitiva de la vista `Nuevos` del centro de pendientes.
- Vocabulario y orden de formularios I2 tras una jornada simulada por el fundador.
- Si colecistitis alitiásica del paciente crítico debe permanecer como ficha independiente.
- Fuente rectora cuando WSES y TG18 difieran para colecistitis grave.
- Versión y permiso de incorporación de la guía UC de antimicrobianos.
- Política local de seguimiento de colecistostomía sin convertirla en regla universal.

### Entrada 8 — Próximo bloque recomendado

1. Validar visualmente I1–I2 en escritorio y móvil con dos casos ficticios urgentes/electivos.
2. Corregir usabilidad, teclado, foco, contraste y cualquier botón defectuoso.
3. Construir I3 como agregado `ClinicalEncounter`: anamnesis, signos vitales, examen físico dirigido, laboratorio/imágenes y curvas, con autoría, versión y estados de ausencia.
4. Completar después la generación SOAP trazable y editable, sin inferencias.
5. Auditar por completo [[Hernia inguinal y femoral - Ficha clínica]] antes de iniciar la siguiente ficha.

### Entrada 9 — Migración activa y publicación local de I2

- Se creó `data/wardos-pre-i2-20260810.sqlite3` mediante la API de respaldo de SQLite antes de aplicar I2.
- El respaldo contiene solo `001` y `002` y aprobó integridad `ok`.
- La base ficticia activa aplicó `003_i2_management.sql`, conserva integridad `ok` e incorporó las seis capacidades I2 a la membresía existente.
- Las tablas I2 nacieron vacías; la migración no inventó problemas, planes, tareas ni interconsultas para episodios previos.
- Se actualizaron servidor, cliente, caché PWA y documentación a versión `0.3.0`.
- Se detectaron cinco procesos WardOS compartiendo el puerto 8042, incluida la instancia 0.2.0 del día anterior. Se verificó que todos ejecutaban `scripts\\run.py`, se cerraron exclusivamente esas instancias y se inició una sola instancia 0.3.0.
- La comprobación final devolvió salud `ok`, política `synthetic-only`, raíz/recursos HTTP 200, interfaz I2 presente y un único listener local.
- Se reintentó la validación visual integrada después de estabilizar el servidor, pero el componente local del navegador volvió a fallar al iniciar por ruta de runtime no encontrada. La validación visual/accesibilidad permanece pendiente y no se declara aprobada.

## 10 Agosto 2026 — Simplificación I2.1 y cierre técnico I3

### Entrada 1 — Alcance, autoridad y secuencia

Se continuó desde el núcleo I2 bajo la secuencia estricta definida: primero simplificar pendientes, luego construir I3 completo y no iniciar I4 antes de superar la puerta de I3. La bóveda local siguió siendo fuente de verdad; `outputs/wardos-pilot` siguió siendo la aplicación activa. Se preservaron como decisiones confirmadas: solo datos ficticios, episodio nuevo vacío, estados de ausencia explícitos, sin supervisión/aprobación, plan humano separado de sugerencias, auditoría en la misma transacción, no eliminación física y piloto individual preparado para colaboración.

### Entrada 2 — Respaldos y migraciones verificadas

- Antes de la simplificación se creó y verificó `data/wardos-pre-simplificacion-20260810.sqlite3`.
- Antes de I3 se creó y verificó `data/wardos-pre-i3-20260810.sqlite3`.
- `004_simplify_task_model.sql` y `005_i3_clinical_encounters_labs.sql` cuentan con reversión y reaplicación probadas solo sobre bases temporales sintéticas.
- La base activa quedó en cinco migraciones y aprobó `PRAGMA integrity_check = ok`.
- La recuperación de una base activa sigue dependiendo del respaldo verificado; los rollback destructivos no son un procedimiento clínico.

### Entrada 3 — I2.1 simplificado según decisión del fundador

- Se retiraron del modelo activo ejecutor externo, horizonte, condición de reevaluación y tipologías de criterio de cierre.
- Una tarea tiene un único responsable opcional y muestra exactamente `Sin asignación`.
- `Cerrar tarea` lleva a `COMPLETED`, conserva autor/hora y admite una nota libre opcional.
- El cierre ofrece `Deshacer` inmediato y la reapertura vuelve lógicamente a `PENDING`; ambas transiciones permanecen.
- Se conservaron `COMPLETED`, `NOT_DONE` y `CANCELLED` sin eliminación física.
- La API rechaza campos retirados en vez de ignorarlos silenciosamente.
- Se agregaron jerarquía visual de prioridad, fecha relativa de actualización, alertas persistentes para críticas/vencidas, búsqueda global, contraste oscuro y modo visita móvil.

### Entrada 4 — ClinicalEncounter I3 construido

- Encuentro con tipo, inicio y fin explícitos, autor, versión y estados `DRAFT → CONFIRMED → CORRECTED`.
- Borrador persistente en servidor y conflicto de versión sin sobrescritura.
- Encuentro nuevo sin componentes; el examen anterior se devuelve únicamente como referencia separada y no se inserta en los campos actuales.
- Componentes: subjetivo, signos vitales/soporte por dato, examen físico estructurado y libre, balance, alimentación, tránsito, movilidad y observaciones de dispositivos.
- Cada componente y elemento conserva `MISSING`, `RECORDED`, `NOT_EVALUATED`, `NOT_APPLICABLE` o `UNKNOWN`.
- Confirmar impide edición directa; corregir conserva instantáneas anteriores y exige motivo.

### Entrada 5 — Dispositivos dinámicos

- Se creó catálogo base extensible por equipo para heridas, drenajes, sondas, ostomías y accesos.
- Cada dispositivo conserva ubicación, fecha de instalación, estado, notas, autoría, versión y revisiones.
- Los estados activos, disfuncionantes y retirados no eliminan el registro.
- Cada encuentro puede documentar observación actual, características, débito y unidad para los dispositivos activos.

### Entrada 6 — Laboratorio, curvas y confirmación humana

- Catálogo extensible de analitos cuantitativos, cualitativos, ordinales y textuales, con paneles base.
- Tres vías: ingreso individual, panel persistente y texto pegado con extracción estricta.
- Guardar panel o texto no crea resultados. Solo la confirmación humana explícita crea cada `LaboratoryResult`.
- Las líneas ambiguas quedan marcadas como no reconocidas; no se adivinan analito, valor o unidad.
- Flujo manual `AVAILABLE → REVIEWED → INCORPORATED`; ninguno demuestra ejecución de una conducta.
- Toda corrección de laboratorio conserva versión anterior, motivo, autor e historial visible.
- Las curvas comparan únicamente analito y unidad normalizada exacta. Muestran delta, porcentaje y dirección aritmética, con `automaticClinicalAssessment = null`.
- Mejoría, empeoramiento, estabilidad o incertidumbre solo pueden ser una evaluación humana explícita.

### Entrada 7 — Interfaz, documentación y publicación local

- Se integraron encuentro, examen, dispositivos, tres métodos de laboratorio, paneles, extracciones, curvas, correcciones e historiales en el espacio del paciente.
- El resumen de cinco bloques usa los encuentros y resultados realmente registrados; ya no anuncia I3 como futuro.
- README, arquitectura, seguridad, pruebas, runbook, modelo de dominio, UX y roadmap se actualizaron a piloto `0.4.0`.
- Se elevó el límite JSON global a 128 KB, manteniendo límites específicos de campos y exclusión total de `/api/` del service worker.
- Se detectaron dos procesos en el puerto 8042, se cerraron exclusivamente esos servidores locales y se publicó una única instancia. `/api/health` respondió `0.4.0`, `synthetic-only`.

### Entrada 8 — Pruebas, resultado y limitación honesta

- Sintaxis JavaScript y compilación Python: aprobadas.
- Suite completa final: **52/52 pruebas aprobadas** en 25,825 segundos antes de la actualización documental final.
- Se probaron aislamiento, CSRF, capacidades, conflictos, auditoría, migraciones/reversiones, borradores persistentes, no herencia, historial de correcciones, unidades incompatibles, deltas y ausencia de interpretación clínica automática.
- El flujo HTTP I3 recorrió creación vacía, guardado, confirmación, corrección, historial, laboratorio individual, texto pegado, confirmación, curva y corrección de resultado.
- La validación visual automatizada no pudo iniciarse: el runtime del controlador integrado devolvió `ruta no encontrada`. No se sustituyó por una herramienta no autorizada y la validación visual/móvil no se declaró aprobada.

### Entrada 9 — Preguntas abiertas y siguiente bloque

- Validar con el fundador el orden, densidad y vocabulario del formulario I3 usando un caso urgente y uno electivo ficticios.
- Decidir qué signos vitales se documentarán como punto, rango o período en cada servicio.
- Validar la profundidad del examen dirigido por patología y si se incorporará un atajo explícito “sin cambios tras reevaluación”.
- Definir modelos futuros para días de antibiótico, tratamientos longitudinales e imágenes; permanecen ausentes y no inferidos.
- Repetir escritorio, móvil, teclado, foco, contraste y botones cuando el controlador visual esté disponible.
- Próximo incremento técnico: I4 — resumen breve/completo y evolución SOAP asistida, trazable y editable, sin sustituir autoría humana ni convertir `Copiado` en registro oficial.

## 10 Agosto 2026 — Cierre extendido post-I2: simplificación, UX e I3–I7

### 1. Simplificación de tareas y UX `Sin asignación`

**Decisiones confirmadas del fundador implementadas:**

- Se eliminó del modelo activo la tipología obligatoria de criterio/evidencia de cierre. `Cerrar tarea` lleva a `COMPLETED`, registra autor y momento y acepta una nota de cierre libre opcional.
- Se eliminó el ejecutor externo estructurado. La tarea conserva un único responsable WardOS opcional; cualquier contexto de tercero permanece como texto humano no estructurado, sin ciclo de vida propio.
- Se retiraron horizonte, reevaluación y referencias derivadas. El juicio sobre mejoría o momento de reevaluación pertenece al profesional.
- `COMPLETED`, `NOT_DONE` y `CANCELLED` continúan separados y no eliminan registros.
- El cierre reversible ofrece `Deshacer` inmediato; la reapertura es lógica y auditada.
- Toda tarea sin responsable muestra exactamente `Sin asignación`, tanto en detalle como listas. Existe filtro y contador propio.
- La API rechaza los campos retirados para detectar clientes obsoletos en vez de descartarlos silenciosamente.

**Migración:** `004_simplify_task_model.sql`, con reversión y reaplicación probadas exclusivamente en bases sintéticas temporales. Respaldo activo previo: `wardos-pre-simplificacion-20260810.sqlite3`.

### 2. Mejoras profesionales de flujo hospitalario

Se completaron las siete mejoras solicitadas:

1. jerarquía visual de prioridad en el censo mediante color y badge;
2. indicadores relativos de actualización en problemas, plan y pendientes;
3. alerta persistente global de pendientes vencidos/críticos;
4. modo oscuro de alto contraste para turno nocturno;
5. buscador global de pacientes accesible desde cualquier vista;
6. cierre reversible con deshacer, conservando confirmación explícita para alta/cancelación;
7. modo visita móvil con resumen de cinco bloques, tipografía/targets táctiles ampliados y menor fricción.

La validación automatizada cubre presencia, contratos y contraste. La inspección visual real de escritorio/móvil sigue pendiente porque el controlador integrado del navegador no pudo arrancar; no se sustituyó por una herramienta no autorizada.

### 3. I3 — Evaluación diaria y laboratorio

**Construido:**

- `ClinicalEncounter` con período explícito, autor, versión y estados `DRAFT → CONFIRMED → CORRECTED`.
- Componentes versionados: subjetivo, signos vitales, examen físico por sistemas, balance, alimentación, tránsito, movilidad y dispositivos.
- Estados explícitos por componente/dato: `MISSING`, `RECORDED`, `NOT_EVALUATED`, `NOT_APPLICABLE`, `UNKNOWN`.
- El examen previo aparece solo como referencia separada; nunca prellena el examen actual.
- Catálogo extensible y seguimiento de heridas, drenajes, sondas, ostomías y accesos.
- Laboratorio individual, por panel persistente y por texto pegado con extracción y confirmación línea a línea.
- Las líneas ambiguas no crean analitos ni valores; panel/texto no crean resultados antes de confirmación humana.
- Estados manuales `AVAILABLE → REVIEWED → INCORPORATED`.
- Curvas solo por analito/unidad comparable, con delta/dirección matemática y evaluación clínica automática nula.

**Migración y respaldo:** `005_i3_clinical_encounters_labs.sql`; `wardos-pre-i3-20260810.sqlite3`.

**Pruebas:** no herencia, historial de correcciones, borradores persistentes, unidades incompatibles, extracción estricta, aislamiento por equipo y conflictos optimistas. Compuerta acumulada al cierre I3: **52 pruebas**.

### 4. I4 — Visita y evolución asistida

**Construido:**

- presentación breve y completa desde los mismos cinco bloques;
- identificación/tiempo, contexto clínico, trayectoria, resultados/tendencias y acción con ausencias explícitas;
- días de antimicrobiano calculados únicamente desde un inicio registrado; ausencia mostrada como `Sin registrar`;
- imágenes versionadas con revisión/incorporación manual;
- compositor SOAP en tres formatos usando solo encuentro confirmado/corregido, laboratorios revisados/incorporados, problemas activos y plan humano;
- trazabilidad por frase mediante referencias e instantáneas de origen;
- advertencias por fuentes ausentes, sin copiar el examen previo;
- borrador editable, persistente, versionado y corregible;
- copia auditada con `officialRegistration: false`; `Copiado` nunca significa registro hospitalario oficial;
- sugerencias fuera del cuerpo SOAP.

**Migración y respaldo:** `006_i4_visit_evolution.sql`; `wardos-pre-i4-20260810.sqlite3`.

**Pruebas:** fuentes confirmadas, vacíos explícitos, trazabilidad por frase, persistencia, conflictos, aislamiento y semántica segura de copia. Compuerta acumulada I4: **59 pruebas**.

### 5. I5, I6 e I7

#### I5 — Continuidad

- Marca personal de última revisión por usuario/episodio, separada de auditoría.
- Actividad posterior calculada por frontera de evento, sin perder cambios del mismo segundo.
- HTTP 409 informa última acción, actor y momento conocidos.
- Responsable principal con versión propia y traspaso auditado: anterior, nuevo, autor, momento, resumen y fotografía de pendientes abiertos.
- El traspaso no cambia problemas, encuentros, laboratorio ni otro contenido clínico.
- Respaldo/migración: `wardos-pre-i5-20260810.sqlite3`; `007_i5_continuity.sql`.
- Compuerta acumulada: **65 pruebas**.

#### I6 — Contingencia y piloto simulado

- Hoja de ronda A4 por paciente o censo, autenticada y `no-store`, con fecha, hora, versión, versión del episodio y `Sin registrar` visible.
- Ensayo real de respaldo, corrupción simulada detectada y restauración íntegra: PASS; inventario y SHA-256 iguales, base activa no modificada.
- Contraste claro/oscuro verificado: mínimo de texto 5,06:1; foco mínimo 7,95:1.
- Escenario de rendimiento con 30 pacientes, 90 encuentros y 90 laboratorios: censo 0,0010 s, resumen 0,0030 s, impresión completa 0,0187 s.
- Jornada ficticia completa con ingreso urgente/electivo, dos días, laboratorio, SOAP, tareas, alta y traslado, sin herencia cruzada.
- Métricas locales de pendientes vencidos abiertos y tiempo de preparación de visita, sin telemetría externa.
- Respaldo/migración: `wardos-pre-i6-20260810.sqlite3`; `008_i6_contingency_metrics.sql`.
- Compuerta acumulada: **71 pruebas**.

#### I7 — Evidencia silenciosa

- Biblioteca desactivada por defecto y configurable por equipo con versión optimista.
- `evidence_library_entries` conserva título, especialidad, versión/fecha, hash, pregunta, fuerza, fuente/año, concordancia MINSAL, riesgos, urgencia, datos esenciales/opcionales y estado de comité.
- Primera entrada: [[Apendicitis aguda - Ficha clínica]], versión `0.3`, revisión `2026-08-09`, SHA-256 `e38c5c4c426aa52758ad9b7927dbef08cfb455602966c0a29055ea8618308d1a`, estado `DRAFT`.
- Manifiesto reproducible de ingreso: 43 archivos de ficha identificados por ruta y SHA-256; solo apendicitis dispone simultáneamente de versión, fecha y estado en el contrato activable. Los otros 42 quedaron referenciados pero no activados, con motivos explícitos como `MISSING_VERSION` o `MISSING_REVISION_DATE`.
- La ficha no se presenta como validada y la propuesta inicial se limita a revisión estructurada; no autoriza tratamiento automático.
- El motor lee solo problema `ACTIVE`, encuentro `CONFIRMED/CORRECTED`, plan humano y laboratorio `REVIEWED/INCORPORATED`.
- Muestra datos usados y ausentes. Si falta un dato esencial persiste `WITHHELD_MISSING_DATA`, devuelve `suggestion: null` y guarda recomendación nula.
- Una propuesta queda en panel separado, con contrato completo, y nunca modifica plan, SOAP o tareas.
- `DRAFT/VALIDATED/REJECTED/EXPIRED` son metadatos de biblioteca; no existe aprobación, firma o supervisión operativa.
- Respaldo/migración: `wardos-pre-i7-20260810.sqlite3` con ocho migraciones e integridad `ok`; `009_i7_silent_evidence.sql`. Base activa final: nueve migraciones, integridad `ok`, versión `0.8.0`.
- Compuerta focal I7 y flujo HTTP aprobados; compuerta acumulada: **78 pruebas**.

### 6. Frente clínico paralelo

En esta continuidad no se declaró ninguna ficha adicional como completada. Se conservaron sin reescritura las fichas ya existentes; I3–I7 y la consistencia del gestor tuvieron prioridad estricta. Aunque la bóveda contiene fichas extensas previas, no se atribuye a esta sesión una auditoría de 17 secciones de las 23 patologías pendientes.

La siguiente ficha del orden clínico sigue siendo [[Hernia inguinal y femoral - Ficha clínica]]. Colecistitis alitiásica continúa como sección diferenciada dentro de la ficha general mientras el fundador decide si merece ficha propia.

### 7. Estado final de pruebas

- Punto de continuidad solicitado: **41 pruebas** aprobadas.
- I3: 52.
- I4: 59.
- I5: 65.
- I6: 71.
- I7 final: **78/78** en 37,565 segundos.
- Compilación Python: aprobada.
- Sintaxis JavaScript: aprobada.
- `scripts/check.py`: nueve migraciones, `PRAGMA integrity_check = ok`.
- Contraste claro/oscuro/foco: aprobado.
- Restauración I6 y rendimiento: PASS.
- No existen pruebas rotas al cierre.

### 8. Preguntas reales para el fundador e insumos conservados

**`Nuevos` en el centro de pendientes — decisión pendiente:**

- `DRAFT` (vigente provisionalmente): simple y auditable; puede incluir tareas antiguas nunca confirmadas.
- creadas desde la última revisión: útil para continuidad personal; depende de que la marca de revisión sea entendida y usada.
- creadas en una ventana temporal: intuitivo para turno/día; el límite horario es arbitrario y sensible a cambios de turno.

**Evidencia antimicrobiana — pendiente:** definir qué versión y licencia de la guía UC puede incorporarse. Debe registrarse como fuente nacional complementaria, no como protocolo universal del centro.

**TG18 versus WSES en colecistitis grave — pendiente:** no se designó una fuente rectora única. La futura ficha/regla debe mostrar población, pregunta, fuerza, fecha, diferencias y contexto de aplicabilidad, preservando ambas cuando no respondan exactamente lo mismo.

**Reapertura de episodios terminales — pendiente:** no se creó una política nueva para `DISCHARGED` o `CANCELLED`. Cualquier reapertura debe definir motivo, autoridad, reconciliación e impacto en continuidad antes de implementarse.

**Comité clínico — pendiente:** composición, quórum, conflictos de interés, periodicidad, vencimiento y procedimiento de actualización extraordinaria. I7 solo preparó metadatos.

**Fuera de alcance conservado:** modo sin conexión, elección PWA/nativa y alojamiento definitivo. No bloquearon la simulación local, pero sí cualquier despliegue con datos autorizados.

### 9. Próximos pasos recomendados

1. **Retomar después de I7, no dentro de un incremento técnico incompleto:** I0–I7 quedaron consistentes y probados en versión `0.8.0`.
2. Ejecutar validación visual manual de escritorio 1280×800 y móvil 390×844/360×740, teclado, foco y todos los botones con casos ficticios urgente/electivo; registrar defectos con request ID.
3. Realizar un piloto individual simulado por el fundador y medir pendientes olvidados/tiempo de preparación; no usar datos reales.
4. Someter la ficha v0.3 de apendicitis y el contrato I7 a revisión clínica/metodológica independiente antes de convertir recomendaciones clínicas específicas en entradas activas.
5. Continuar el frente clínico desde [[Hernia inguinal y femoral - Ficha clínica]], completando una ficha de 17 secciones por vez y verificando fuentes/MINSAL sin fabricar enlaces.
6. Definir la próxima fase de producto: endurecimiento para piloto autorizado, gobernanza de biblioteca y despliegue seguro. Esto requiere decisiones jurídicas, institucionales y técnicas; no se infiere autorización desde el piloto sintético.

## 2026-08-10 — Simplificación del espacio del paciente (v0.8.1)

### Observación del fundador

La ficha individual exponía demasiados botones simultáneamente. Esto aumentaba la carga visual y hacía menos evidente el recorrido diario, aunque las capacidades fueran necesarias.

### Decisión confirmada

- Simplificar la interfaz del paciente sin eliminar funciones clínicas o de gestión.

### Propuesta implementada para validar en el piloto

- Mantener visible el resumen de visita en cinco bloques.
- Mostrar únicamente tres acciones primarias debajo del resumen: **Evolucionar y registrar datos**, **Pendientes y plan** y **Preparar SOAP**.
- Agrupar las herramientas existentes en cuatro secciones desplegables cerradas por defecto: evolución/resultados, pendientes/plan, preparación SOAP y más opciones.
- Conservar abierta la sección activa durante las actualizaciones del mismo paciente y volver al estado simple al cambiar de paciente.
- Mantener navegación por teclado, foco visible, contraste y adaptación móvil.

No se retiraron formularios, estados, historiales ni controles de seguridad. La reorganización es de presentación y navegación, no de modelo clínico ni de datos.

### Verificación

- Versión: `0.8.1`.
- Compilación Python y sintaxis JavaScript: aprobadas.
- Suite completa: **79/79 pruebas** en 40,024 segundos.
- SQLite: nueve migraciones e integridad `ok`.
- Contraste claro, oscuro y foco: aprobado.
- Revisión visual automatizada pendiente: el controlador integrado del navegador no pudo iniciarse en esta sesión. La prueba manual del fundador sigue siendo necesaria para valorar si la reducción visual es suficiente.

### Pregunta abierta

- Tras probar esta versión, decidir si las tres acciones principales son las correctas o si **Preparar SOAP** debe quedar dentro de **Evolucionar y registrar datos** para reducir la portada a dos acciones.

## 2026-08-10 — Línea base previa a corrección Evolucionar/SOAP/Modo visita

### Integridad y respaldo

- Versión activa verificada: `0.8.1`.
- Línea base: **79/79 pruebas automáticas aprobadas** en 37,872 segundos.
- SQLite: nueve migraciones e integridad `ok`.
- Respaldo consistente creado mediante la API de respaldo de SQLite: `outputs/wardos-pilot/data/wardos-pre-correccion-20260810.sqlite3`; integridad `ok` y política `synthetic-only` verificadas.

### Tres acciones encontradas antes de migrar

La interfaz v0.8.1 mostraba bajo el resumen de cinco bloques una navegación `patient-primary-actions` con tres botones de nivel superior:

1. **Evolucionar y registrar datos** → abría el `details[data-workspace="clinical"]`, titulado “Evolución y resultados”, con encuentro diario, examen físico, dispositivos y laboratorio.
2. **Pendientes y plan** → abría el `details[data-workspace="management"]`, con problemas, objetivos, plan humano y tareas.
3. **Preparar SOAP** → abría el `details[data-workspace="soap"]`, con antimicrobianos, imágenes, selector de encuentro/formato, botón “Componer borrador” y borradores SOAP trazables.

El llamado **Modo visita** tenía dos representaciones distintas: un botón global que únicamente activaba una clase visual `round-mode`, y un resumen de cinco bloques siempre visible al abrir el paciente. El resumen ya incluía conteos y listado de tareas, pero no mostraba el plan humano completo ni funcionaba como una de las acciones principales del paciente. Esta es la ambigüedad que se corrige en la siguiente unidad de trabajo.

### Decisión confirmada del fundador que reemplaza el modelo anterior

- La portada del paciente tendrá dos acciones principales: **Evolucionar** y **Modo visita**.
- El SOAP será una salida automática y editable de Evolucionar después de confirmar el encuentro, no una tercera acción independiente.
- Modo visita será una vista en vivo que reúne identificación/tiempo, historia/contexto, estado actual y pendientes/plan, mostrando ausencias explícitas.

## 2026-08-11 — Corrección 0.8.2, piloto de ocho casos y cierre de validación

### 1. Alcance y línea base

Se ejecutó el prompt maestro en el orden solicitado, preservando la bóveda como fuente de verdad y la aplicación `outputs/wardos-pilot` como artefacto activo. Antes de cambiar el modelo:

- versión activa `0.8.1`;
- 79/79 pruebas aprobadas en 37,872 segundos;
- nueve migraciones e integridad SQLite `ok`;
- respaldo consistente `data/wardos-pre-correccion-20260810.sqlite3`, verificado `ok`;
- tres acciones observadas y documentadas: Evolucionar y registrar datos, Pendientes y plan, Preparar SOAP.

### 2. Modelo corregido y decisiones confirmadas

- La portada del paciente muestra exactamente dos acciones: **Evolucionar** y **Modo visita**.
- Evolucionar reúne el registro clínico, problemas/objetivos, plan humano, pendientes e imágenes/antimicrobianos relacionados.
- Confirmar o corregir un encuentro genera automáticamente un único borrador SOAP completo.
- El análisis SOAP se presenta como un análisis general único; conserva fuentes y no sustituye el razonamiento del profesional.
- Copiar o registrar el SOAP exige que el usuario revise/guarde S, O, A y P; “copiado” no equivale a registro hospitalario.
- Modo visita es una proyección en vivo del último dato confirmado, laboratorios/imágenes, curvas, pendientes, objetivos y plan humano. No tiene botón de generación.
- El antiguo botón global fue renombrado **Vista compacta** para no confundirse con Modo visita.

### 3. Simplificación y seguridad UX

- El encuentro denso se dividió en tres grupos plegables: síntomas/signos/examen; balance/alimentación/tránsito/movilidad; heridas/dispositivos.
- Se añadieron recordatorios de examen físico por contexto para apendicular, biliar, hernia, obstrucción, complicación posoperatoria, oncología, isquemia y trauma. Son ayudas de lectura y nunca autocompletan hallazgos.
- Los errores de servidor incluyen una instrucción clara para abrir `INICIAR_WARDOS.cmd`; errores API pueden mostrar un código de ayuda.
- No se añadieron valores clínicos por defecto ni persistencia de datos en el navegador.

### 4. Piloto sintético de ocho casos

Se creó `scripts/simulated_pilot_eight_cases.py` y su prueba automatizada. La base del escenario vive en un directorio temporal y se elimina al finalizar. Casos: apendicular urgente, colecistitis, hernia electiva, obstrucción intestinal, complicación posoperatoria, oncología colorrectal, isquemia vascular y trauma abdominal.

Resultados agregados conservados en `data/simulated-pilot-eight-cases-20260810.json`:

- 8 pacientes y episodios ficticios independientes;
- 23 días-paciente/encuentros confirmados;
- 28 resultados de laboratorio mediante ingreso individual, panel y texto pegado con confirmación humana;
- 23 borradores SOAP;
- 8 tareas abiertas, de las cuales 3 vencidas permanecieron visibles;
- 265 eventos de auditoría;
- preparación computacional mediana de Modo visita: 2,33 ms; máximo 2,48 ms;
- integridad SQLite `ok` y ninguna herencia cruzada detectada.

El tiempo humano de preparación no se simuló: requiere observación del fundador y no se reemplaza por latencia computacional.

### 5. Validación real de escritorio, móvil y recuperación

- Escritorio: dos botones principales; Evolucionar y Modo visita se excluyen mutuamente; Modo visita mostró plan y pendiente actual sin botón “generar”.
- Ancho móvil 390 × 844: botones apilados de 356 px, diálogo de 390 px sin desborde horizontal y grupos plegables.
- Navegación de teclado/foco conserva pruebas automáticas; el envío de Tab del controlador integrado fue limitado y queda observación humana adicional.
- Servidor detenido intencionalmente: la aplicación en caché mostró “WardOS no está disponible… Abre INICIAR_WARDOS.cmd”. Tras reiniciar 0.8.2, el censo reapareció sin pérdida.
- Los archivos auxiliares usados para simular el ancho móvil fueron eliminados después de la prueba.

### 6. Biblioteca clínica auditada

Se verificaron fuentes primarias/oficiales abiertas (MINSAL/DIPRECE, EHS/HerniaSurge, ASGE, Tokyo Guidelines, ACG, WSES, ASCRS, WHO y CDC). Nueve fichas quedaron con exactamente 17 secciones, versión, fecha, responsable editorial y estado **Borrador basado en evidencia, no validado clínicamente**:

1. Hernia inguinal y femoral.
2. Hernia ventral e incisional.
3. Coledocolitiasis y colangitis.
4. Pancreatitis aguda y necrosis pancreática.
5. Obstrucción de intestino delgado.
6. Diverticulitis aguda y complicada.
7. Perforación gastroduodenal.
8. Cáncer colorrectal hospitalizado.
9. Nueva ficha transversal de complicaciones posoperatorias abdominales.

Correcciones relevantes:

- sí existe una guía MINSAL histórica de hernias de pared abdominal; se presenta como fuente nacional desactualizada y se contrasta con EHS/HerniaSurge 2023–2026;
- DIPRECE publicó en 2025 un resumen ejecutivo actualizado para cáncer colorrectal; reemplaza la afirmación de que solo había material 2013/2018;
- ninguna ficha nueva fue activada como recomendación: el manifiesto inventaría 44 fichas, 10 completas por metadatos y una sola entrada activa en la aplicación (apendicitis en estado técnico de borrador).

### 7. Archivos técnicos modificados

- `src/wardos/composition.py`: proyección viva, imágenes confirmadas y análisis general único; revisión humana obligatoria para copiar/registrar.
- `src/wardos/server.py`: SOAP automático en la transacción de confirmación/corrección.
- `public/app.js`, `public/index.html`, `public/styles.css`, `public/service-worker.js`: dos acciones, bloques plegables, examen contextual, móvil y recuperación.
- `scripts/simulated_pilot_eight_cases.py`, `scripts/catalog_evidence_library.py` y `evidence/library-intake-manifest.json`.
- pruebas de composición, HTTP, activos estáticos y piloto de ocho casos.
- versión de aplicación/documentación técnica: `0.8.2`.

### 8. Compuerta final

- Sintaxis JavaScript: aprobada.
- Pruebas dirigidas posteriores al cambio: 34/34 aprobadas.
- Piloto de ocho casos: aprobado.
- Suite completa final: **82/82 pruebas aprobadas en 70,494 segundos**.
- Servidor activo: `http://127.0.0.1:8042/`, versión `0.8.2`, política `synthetic-only`.
- No quedaron pruebas rotas ni archivos temporales de validación.

### 9. Decisiones confirmadas, propuestas y preguntas abiertas

**Confirmado:** dos acciones; SOAP automático revisable; Modo visita vivo; gestión como núcleo; datos solo ficticios; sin supervisión/aprobación interna; biblioteca no activa sin gobernanza.

**Propuesta ya implementada para evaluar:** recordatorios contextuales de examen sin autocompletar, tres grupos plegables y ficha transversal posoperatoria.

**Preguntas abiertas:**

1. Medir con el fundador el tiempo humano y los errores de preparación en un piloto longitudinal con casos ficticios propios.
2. Determinar si WardOS necesita una ficha operatoria estructurada separada; hoy usa tipos `POSTOPERATIVE` y `EVENT`.
3. Completar prueba humana de teclado en dispositivos/navegadores objetivo.
4. Definir comité, quórum, conflictos de interés, caducidad y mecanismo de actualización antes de activar las nueve fichas.
5. Definir alojamiento, funcionamiento sin conexión y evolución PWA/nativa antes de cualquier piloto autorizado con datos no ficticios.
6. Mantener abierta la asignación exacta del territorio aórtico y otras fronteras subespecialistas según centro.

## 2026-08-11 — Diseño del Piloto individual longitudinal Ronda 1

### Propósito

Se diseñó el paquete documental para medir tiempo humano, errores, omisiones, carga cognitiva y utilidad percibida con el fundador como único usuario. Esta sesión no modificó código, base de datos ni aplicación y no ejecutó el piloto.

### Revisión de fuente de verdad

- Se inventariaron 108 notas Markdown de la bóveda y se revisaron constitución, fundamentos, flujo clínico, modelos de dominio, UI-UX, módulos quirúrgicos, arquitectura, roadmap, ADR y diario.
- Para los escenarios se revisaron específicamente [[Coledocolitiasis y colangitis - Ficha clínica]], [[Obstrucción de intestino delgado - Ficha clínica]], [[Cáncer colorrectal hospitalizado - Ficha clínica]] y [[Complicaciones posoperatorias abdominales - Ficha clínica]].
- Se conservó su estado real: borradores basados en evidencia, no validados clínicamente ni elegibles para activación automática.
- No existía un protocolo longitudinal equivalente; se creó un paquete nuevo sin reemplazar notas previas.

### Casos seleccionados

1. `PIL-R1-A`: colangitis aguda por coledocolitiasis, cuatro días.
2. `PIL-R1-B`: cirugía colorrectal electiva por cáncer de recto, cuatro días.
3. `PIL-R1-C`: obstrucción adhesiva de intestino delgado, tres días.

Los once encuentros se distribuyen en cinco jornadas simuladas y se superponen para probar priorización de censo, continuidad y recuperación de pendientes.

### Entregables

El índice [[00 - Índice del piloto]] enlaza:

- protocolo de ejecución y definiciones operacionales;
- selección, calendario y once tarjetas secuenciales;
- pauta del observador separada de las tarjetas;
- matriz de cobertura funcional;
- instrumento manual de observación;
- pauta de evaluación del SOAP;
- métricas y umbrales exploratorios;
- entrevista final de usabilidad;
- registro de hallazgos/backlog;
- checklist y criterios de interrupción.

### Decisiones confirmadas preservadas

- Gestión primero; dos acciones por paciente; encuentro vacío; SOAP automático con revisión humana; Modo visita vivo; plan humano separado; interconsultas en papel como pendientes; datos solo ficticios; sin aprobación/supervisión interna.

### Propuestas metodológicas de Ronda 1

- Tres casos parcialmente concurrentes.
- Fecha Cero ficticia y separación entre tiempo clínico simulado y fecha real.
- Tarjetas sin futuro visibles durante el evento y pauta completa cerrada hasta terminar el cronometraje.
- Tiempos de escritorio y celular analizados por separado.
- Umbrales usados como señales de producto, no como estándares validados.

### Limitaciones

- Un usuario, casos preparados, entorno sintético y sin presión de sala real.
- No evalúa resultados clínicos, validez de recomendaciones ni adopción institucional.
- La ficha operatoria estructurada continúa fuera del producto actual; el caso B usa texto disponible y registra la fricción.

### Preguntas abiertas

1. Fecha real y Fecha Cero de ejecución.
2. Dispositivo principal y eventual exploración móvil.
3. Ejecución comprimida o distribuida en varios días reales.
4. Confirmación o modificación de casos antes de congelar la versión ejecutada.

### Estado

**Protocolo diseñado; Piloto individual longitudinal — Ronda 1 pendiente de ejecución por Jorge.**

## 2026-08-11 — Implementación posterior al primer encuentro de Ronda 1

### Hallazgos observados incorporados

1. Faltaba un espacio estable para registrar la anamnesis remota y el estado completo de ingreso sin abrir una evolución diaria.
2. El registro de ecografía/estudios podía perderse al cerrar y no ofrecía una corrección clara.
3. La prioridad de ronda era difícil de encontrar y el modelo anterior agregaba fricción innecesaria.

### Decisiones confirmadas

- Se implementó **Ingreso clínico** por episodio, progresivo, vacío por defecto, versionado, visible en Modo visita y separado de la evolución diaria.
- Se organizaron cuatro grupos: identificación/enfermedad actual; antecedentes/tratamientos; contexto basal; estado al ingreso.
- Estudios y procedimientos usan campos mínimos, borrador recuperable en servidor, confirmación explícita, edición versionada e historial. Registrar implica revisión humana; no existe un segundo botón de revisión.
- La prioridad personal usa Alta, Media y Baja, se cambia con un toque desde censo o paciente, no exige motivo y conserva auditoría. Sin priorizar es ausencia de decisión.
- No se introdujeron datos reales, recomendaciones automáticas, aprobación ni supervisión.

### Implementación y verificación

- Migraciones nuevas: `011_complete_admission_history`, `012_imaging_capture_safety` y `013_round_priority_three_levels`, todas reversibles sobre base sintética.
- Se corrigió una regresión detectada durante prueba visual: una sección compuesta vacía ya no aparece como registrada.
- Se verificaron ingreso, visita, historial, recuperación/registro/corrección de estudio y prioridad desde ambos accesos en navegador real.
- Se verificó escritorio y 390 × 844 px sin desbordamiento horizontal ni errores de consola.
- Compuerta completa: **95 pruebas automáticas aprobadas en 74,489 s**.
- Versión del piloto: **0.9.0**.

### Propuestas

- Medir en los siguientes encuentros tiempo de ingreso, omisiones, recuperaciones/correcciones de estudios y uso de prioridad.
- Evaluar un bloque perioperatorio opcional y eventual separación de imágenes/procedimientos solo con evidencia de uso.
- Considerar en el futuro reutilización explícita y reconciliada de antecedentes; nunca herencia automática.

### Preguntas abiertas

1. ¿Qué campos mínimos permiten considerar suficientemente completo el ingreso sin bloquear el trabajo?
2. ¿La prioridad tendrá además una capa compartida cuando exista colaboración?
3. ¿Imágenes y procedimientos necesitan modelos separados?
4. ¿La fecha de un procedimiento debe poder sugerir el día actual o permanecer vacía?

### Estado

**Bloque correctivo 0.9.0 terminado y verificado; Ronda 1 puede continuar desde el siguiente encuentro usando los instrumentos existentes.**

## 2026-08-27 — Consolidación, diseño adaptativo y tratamiento actual

### Decisiones confirmadas preservadas

- La bóveda contiene ahora la aplicación ejecutable vigente en `application/wardos-pilot`; las copias 0.1.0 permanecen como respaldo histórico.
- El paciente nuevo continúa vacío y el entorno sigue limitado a datos ficticios.
- La gestión, el plan escrito por el profesional y las sugerencias permanecen separados; no existe supervisión ni aprobación operativa.
- En computador se usa censo y ficha en patrón lista-detalle; en teléfono la ficha ocupa la pantalla completa.

### Implementación verificada

- Filtros del censo plegados por defecto, paciente activo visible y tres pestañas accesibles: Ingreso clínico, Evolucionar y Visita.
- Navegación de pestañas con flechas, Inicio y Fin; sin desbordamiento a 390 × 844 px ni en 1440 × 1024 px.
- Nueva migración `015_current_hospital_treatments`: tratamiento hospitalario explícito, versionado y auditable, con estados activo, completado y cancelado.
- Visita clínica muestra tratamiento actual y antimicrobianos sin deducirlos desde el plan.
- PWA conserva sólo archivos estáticos y actualizó su identidad cromática azul hospitalaria.
- Integridad SQLite, respaldo, corrupción simulada y restauración: `PASS`; base activa no modificada por el ensayo.
- Compuerta completa: **113 pruebas automáticas aprobadas en 106,527 s**.

### Propuestas

- Automatizar un recorrido de navegador completo que cubra ingreso, evolución, laboratorio, tratamiento, pendientes y visita en ambas disposiciones.
- Medir en el piloto humano si los cuatro bloques de Visita necesitan más compactación.

### Preguntas abiertas

1. Definir si tratamientos no farmacológicos necesitan categorías configurables después de observar uso real.
2. Determinar si el bloque perioperatorio será transversal o propio de cada subespecialidad.
3. Mantener pendiente alojamiento, HTTPS y autorización institucional antes de cualquier uso con datos no ficticios.

### Estado

**Incremento adaptativo y tratamiento actual implementados y verificados; continúa la automatización del recorrido clínico completo.**

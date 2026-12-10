> **Archivado el 10 de diciembre de 2026.** La aplicación vigente es Ronda instalable, en
> [`app/`](../../app/), publicada en https://jorgevillagrareyes-dotcom.github.io/ronda/
> (decisión en el ADR-006). Este piloto se conserva como referencia; ya no se prueba en
> GitHub ni recibe cambios. Su último estado verificado está en la etiqueta `piloto-0.9.0`.

# Ronda — Piloto individual 0.9.0

Base web reproducible de Ronda. Con pacientes completamente ficticios permite gestionar la sala, documentar un ingreso clínico estable por hospitalización, registrar evaluaciones, tratamientos y resultados, preparar la visita, componer borradores SOAP trazables, conservar continuidad, usar una contingencia imprimible y evaluar una biblioteca clínica versionada sin mezclar propuestas con el plan escrito por el profesional.

## Estado y advertencia

**Estado:** cimiento técnico de simulación.  
**Política de datos:** exclusivamente ficticios y no identificables.  
**Uso asistencial:** no autorizado.  
**Fuente clínica oficial:** no existe integración con sistemas hospitalarios.

Esta entrega no es una historia clínica electrónica, no prescribe, no diagnostica y no está preparada para almacenar datos reales. El servidor incluido utiliza la biblioteca estándar de Python y está pensado para desarrollo y simulación local; debe reemplazarse o colocarse detrás de una plataforma web de producción antes de cualquier despliegue autorizado.

## Qué incluye la versión 0.9.0

### Acceso directo opcional del piloto local

Por solicitud del propietario, esta instalación puede abrir el censo sin correo ni contraseña mediante `WARDOS_LOCAL_PILOT_USER_ID` en `.env` (archivo local no versionado). El valor identifica explícitamente una cuenta existente: no se crea otra cuenta ni se cambia su contraseña, equipo o historial. Quitar esa variable y reiniciar restaura el acceso con contraseña.

Este modo solo admite loopback (`127.0.0.1` o `::1`), usuario activo con equipo de simulación y peticiones locales del mismo origen. Se mantienen cookies de sesión, CSRF, capacidades y auditoría; **no se verifica la identidad de la persona que usa el computador**. Cualquiera con acceso a esta instancia local puede acceder a ese censo ficticio. No habilitar para datos reales, computadores compartidos o servidores públicos. El modo está desactivado por defecto y no se activa en los tests habituales.

Verificación del cambio: 150 pruebas internas aprobadas, recorrido habitual de 58 pasos aprobado y 2 recorridos adicionales de acceso directo (escritorio/móvil). Estos últimos se repiten con `py -3.12 scripts/browser_checks.py --local-access`, siempre en base temporal. También se verificó apertura del censo de la instancia local sin formulario, conservando el número total de episodios.

### Funciones del piloto

- aplicación web responsiva para escritorio y celular;
- estructura instalable tipo PWA que almacena en caché solo archivos estáticos, nunca respuestas clínicas de la API;
- autenticación individual con contraseña derivada mediante scrypt;
- sesiones aleatorias almacenadas como hash, cookie `HttpOnly` y protección CSRF;
- SQLite con claves foráneas, transacciones explícitas, WAL y comprobación de integridad;
- organización, equipo, usuario y capacidades separadas, aunque el piloto tenga un solo usuario;
- pacientes y episodios obligatoriamente ficticios;
- episodio nuevo en borrador y formulario vacío, sin valores clínicos de ejemplo;
- ingreso progresivo con estados explícitos para registrado, faltante, no evaluado, no aplicable y desconocido;
- edición del agregado paciente-episodio con versión optimista y rechazo de sobrescrituras conflictivas;
- búsqueda y filtros del censo por texto, estado, vía clínica y prioridad personal;
- activación, traslado, alta y cancelación mediante transiciones válidas con historial;
- reconciliación explícita del trabajo abierto al cerrar o trasladar un episodio, sin eliminarlo;
- prioridad personal de visita alta, media o baja, asignable con un toque y sin justificación obligatoria;
- auditoría de sesión, creación, corrección, transición y cambios de prioridad;
- controles de aislamiento por equipo en cada consulta;
- estados visibles `Sin registrar` y `No evaluado`;
- problemas clínicos separados con estados y revisiones;
- objetivos diarios vinculables a problemas;
- plan con procedencia profesional visible y revisiones, separado de las sugerencias;
- pendientes con un único responsable, prioridad, fecha límite y nota de cierre libre opcional;
- cierre de tarea en una acción reversible, con opción inmediata de deshacer;
- etiqueta exacta `Sin asignación`, filtro propio y contadores visibles;
- búsqueda global, jerarquía visual de prioridad, alertas persistentes, modo visita móvil y contraste oscuro;
- dependencias entre pendientes sin cierres automáticos;
- centro de pendientes con vistas abiertos, nuevos, críticos, vencidos, esperando, sin asignar y completados;
- interconsultas tratadas como tareas en papel, con recorrido hasta respuesta revisada/cierre;
- reconciliación individual de cada pendiente al trasladar, dar de alta o cancelar un episodio;
- visita clínica en cuatro bloques: identificación/tiempo, historia/ingreso, estado actual y pendientes/plan;
- espacio del paciente con tres acciones principales —Ingreso clínico, Evolucionar y Visita— y funciones restantes agrupadas por divulgación progresiva;
- ficha de foco completo en computador, con botón explícito para volver al censo, y ficha modal de pantalla completa en teléfono;
- refresco acotado por dominio: un guardado recarga solo los agregados que ese guardado pudo cambiar, y todo formulario sin guardar de la ficha sobrevive al refresco;
- jerarquía de la ficha de arriba abajo: alergias, tratante y problemas activos legibles sin desplegar nada, y recién después las pestañas de trabajo;
- **Procedimientos** como interfaz principal del módulo quirúrgico: encabeza el procedimiento realizado, su fecha, hallazgos y complicaciones informadas, con la preparación preoperatoria conservada como divulgación secundaria;
- nombre de tratante como un único campo escrito por el profesional, separado de la responsabilidad de seguimiento del equipo y de su historial de traspasos;
- encuentros clínicos rutinarios con fecha y hora actuales automáticas, estados `Borrador`, `Confirmado` y `Corregido`, historial y control de versión;
- subjetivo, signos vitales por dato, examen físico dirigido, balance, alimentación, tránsito, movilidad y dispositivos con estados explícitos de ausencia;
- encuentro nuevo completamente vacío y examen físico previo disponible solo como referencia separada, nunca copiado en el formulario actual;
- catálogo extensible de heridas, drenajes, sondas, ostomías y accesos, con observación y débito por período;
- catálogo extensible de analitos e ingreso individual, por panel persistente o por texto pegado con confirmación línea a línea;
- laboratorio con registro directo, correcciones e historial versionado; registrar equivale a confirmar el examen, valor, unidad y fecha introducidos;
- curvas separadas por unidad exacta, delta y dirección numérica, sin calificación clínica automática;
- días de antimicrobiano calculados solo desde un inicio registrado por el usuario;
- tratamiento hospitalario actual estructurado y versionado, separado de medicamentos habituales, antimicrobianos, plan y sugerencias;
- registro versionado de imágenes con revisión e incorporación manual;
- SOAP automático, editable y trazable al confirmar/corregir un encuentro; exige revisión humana de S/O/A/P antes de copiar o registrar;
- protección P0 del SOAP mediante borrador recuperable por usuario, comparación exacta del texto persistido y bloqueo de copia/registro ante cambios pendientes;
- creación rutinaria de encuentros eligiendo solo el tipo, con fecha/hora actual auditada automáticamente;
- registro interno automático de campos diarios: contenido no vacío equivale a `Registrado` y vacío a `Sin registrar`, sin selectores repetidos;
- trazabilidad de cada frase generada a sus fuentes, advertencias por vacíos y tres formatos;
- borradores editables, persistentes y versionados; copia auditada que declara que no es registro hospitalario oficial;
- actividad por episodio desde la última marca personal de revisión, sin alterar la auditoría general;
- advertencia de posibles datos desactualizados y conflictos HTTP 409 con acción, autor y fecha del último cambio;
- responsable principal versionado y traspaso con resumen y fotografía de pendientes, sin modificar contenido clínico;
- hoja de ronda A4 por paciente o censo, con hora, versión y estados ausentes explícitos;
- métricas locales de pendientes vencidos abiertos y duración de preparación de visita, sin telemetría externa;
- ensayo reproducible de respaldo, corrupción simulada y restauración íntegra;
- contraste claro/oscuro verificado, foco visible y escenario de rendimiento con 30 pacientes;
- jornada quirúrgica ficticia urgente y electiva, multidiaria, ejecutada de extremo a extremo;
- biblioteca desactivada por defecto y configurable sin alterar el gestor;
- ficha de apendicitis referenciada como versión 0.3, revisión 2026-08-09 y hash SHA-256, conservando su estado `DRAFT`;
- manifiesto de ingreso que referencia por ruta y hash las 43 fichas halladas en la bóveda; solo una cumple metadatos activables y las demás muestran el motivo de inelegibilidad sin inventar versión/fecha;
- evaluación explícita que lee problemas activos, encuentros confirmados/corregidos, plan y laboratorios confirmados;
- panel visual propio para pregunta, datos usados, datos ausentes, recomendación/fuerza, fuente/año, concordancia MINSAL, beneficios/riesgos, urgencia y estado;
- retención de la recomendación cuando falta cualquier dato esencial, con ausencias visibles;
- metadatos de futura revisión por comité sin aprobación, firma o supervisión dentro del flujo operativo;
- pruebas que comparan plan y tareas antes/después de una propuesta para demostrar que no son modificados;
- pruebas automáticas de autenticación, CSRF, aislamiento, auditoría y no herencia;
- configuración inicial desde la propia web, disponible solo mientras no exista ningún usuario;
- iniciador para Windows que levanta el servidor y abre el navegador automáticamente.

## Abrir Ronda de la forma más sencilla en Windows

1. Instala Python 3.12 si todavía no está disponible.
2. Abre la carpeta del proyecto.
3. Haz doble clic en `INICIAR_RONDA.cmd`.
4. No cierres la ventana negra mientras uses Ronda.
5. En la primera apertura, crea tu nombre, correo y contraseña desde la pantalla web.
6. Confirma que utilizarás exclusivamente pacientes inventados.

En aperturas posteriores aparecerá directamente el inicio de sesión. Para detener Ronda, vuelve a la ventana negra y presiona `Ctrl+C`.

## Recuperación local de contraseña del piloto

El propietario u operador autorizado del computador puede ejecutar `RESTABLECER_CONTRASENA.cmd`, indicar el correo y escribir dos veces una contraseña nueva de al menos 12 caracteres. La escritura se oculta; nunca se solicita la contraseña por chat ni por argumentos del comando. Tras confirmar `CAMBIAR`, se modifica solo la credencial de esa cuenta, se revocan sus sesiones y se deja un evento de auditoría sin contraseña ni hash. No se borran pacientes, episodios o equipos. No crea cuentas ni bases nuevas, no envía correos y no existe un endpoint público de recuperación. Esta herramienta administrativa local es exclusivamente para el piloto; no constituye recuperación de identidad para producción.

Pruebas específicas: `py -3.12 -m unittest discover -s tests -p test_local_password_recovery.py -q`. Dos comprobaciones aprobadas en base temporal; no se ha ejecutado un restablecimiento sobre la cuenta del usuario durante su preparación.

## Qué no incluye todavía

- archivos DICOM ni visor de imágenes; I4 registra el informe y síntesis humana;
- colaboración multiusuario activa;
- fichas clínicas validadas por un comité o biblioteca completa para todas las patologías;
- reglas clínicas ejecutables de manejo farmacológico, operatorio o alta: la única ficha cargada en I7 sigue siendo un borrador y su propuesta inicial es de revisión estructurada;
- sincronización sin conexión;
- alojamiento con HTTPS;
- uso de datos reales.

Estos límites permanecen fuera del piloto validado y no aparecen como capacidades clínicas supuestamente aprobadas.

## Requisitos reproducibles

| Requisito | Versión fijada | Motivo |
|---|---|---|
| Python | 3.12.x | Runtime disponible, mantenido y con biblioteca estándar suficiente para I0. |
| SQLite | versión incluida con Python | Evita instalar o administrar un servidor de base de datos durante el piloto individual. |
| Navegador | versión moderna de Chrome, Edge, Safari o Firefox | Requiere `dialog`, módulos JavaScript y CSS responsivo. |
| Sistema operativo | Windows 10/11, macOS o Linux | El código usa rutas portables; las instrucciones incluyen variantes. |

No hay paquetes de terceros ni un paso `pip install`. Esto reduce variaciones del entorno y permite revisar todo el código ejecutado.

## Estructura del proyecto

```text
ronda-pilot/
├── INICIAR_RONDA.cmd           Apertura con doble clic en Windows
├── .env.example                 Configuración documentada, sin secretos
├── migrations/
│   ├── 001_initial.sql          Esquema inicial reproducible
│   ├── 002_i1_episode_lifecycle.sql
│   ├── 003_i2_management.sql    Problemas, objetivos, plan, tareas e interconsultas
│   ├── 004_simplify_task_model.sql Simplificación reversible de gestión
│   ├── 005_i3_clinical_encounters_labs.sql Encuentros, dispositivos y laboratorio
│   ├── 006_i4_visit_evolution.sql Resumen, antimicrobianos, imágenes y evolución SOAP
│   ├── 007_i5_continuity.sql Revisión personal, conflictos y traspasos
│   ├── 008_i6_contingency_metrics.sql Métricas locales de contingencia
│   ├── 009_i7_silent_evidence.sql Biblioteca versionada y evaluaciones separadas
│   ├── 010_lab_entry_preferences.sql Unidades personales predeterminadas
│   ├── 011_complete_admission_history.sql Anamnesis estable de la hospitalización
│   ├── 012_imaging_capture_safety.sql Recuperación y flujo de estudios
│   ├── 013_round_priority_three_levels.sql Prioridad personal Alta/Media/Baja
│   ├── 014_evolution_edit_recovery.sql Recuperación segura de edición SOAP
│   ├── 015_current_hospital_treatments.sql Tratamiento hospitalario actual versionado
│   └── rollback/                Reversiones solo para desarrollo/pruebas ficticias
├── evidence/
│   └── library-intake-manifest.json Inventario de 44 fichas por ruta y hash
├── public/
│   ├── index.html               Estructura accesible de la interfaz
│   ├── styles.css               Diseño responsivo
│   ├── print.css                Diseño de la hoja impresa (A4)
│   ├── app.js                   Cliente web y llamadas a la API
│   ├── manifest.webmanifest     Metadatos PWA
│   ├── service-worker.js        Caché exclusiva de archivos estáticos
│   └── icon.svg                 Ícono local
├── scripts/
│   ├── bootstrap_user.py        Crea el usuario y equipo del piloto
│   ├── check.py                 Verifica runtime, migraciones e integridad
│   ├── validate_synthetic_flow.py Valida I1/I2 sin tocar la base activa
│   ├── catalog_evidence_library.py Cataloga fichas por ruta, versión, fecha y hash
│   ├── print_preview.py         Rinde la hoja impresa en PNG y PDF A4, en base temporal
│   ├── launch.py                Inicia y abre el navegador
│   ├── serve.py                 Inicia sin abrir pestañas, para reinicios controlados
│   └── run.py                   Inicia el servidor local
├── src/wardos/
│   ├── config.py                Configuración y validación de entorno
│   ├── database.py              Conexiones, migraciones y transacciones
│   ├── security.py              Contraseñas, sesiones y principal autenticado
│   ├── bootstrap.py             Aprovisionamiento individual
│   ├── repository.py            Consultas siempre acotadas al equipo
│   ├── management.py            Dominio I2 y reglas de estados/reconciliación
│   ├── clinical.py              Dominio I3, versiones, catálogos, curvas y confirmación
│   ├── composition.py           Resumen de visita y evolución SOAP de I4
│   ├── continuity.py            Revisión personal y traspaso de I5
│   ├── contingency.py           Impresión y métricas locales de I6
│   ├── evidence.py              Biblioteca silenciosa y contrato de propuestas I7
│   ├── audit.py                 Eventos de auditoría inmutables
│   └── server.py                API, archivos estáticos y cabeceras de seguridad
├── tests/                       Pruebas unitarias e integración HTTP
└── docs/                        Arquitectura, seguridad, operación y pruebas
```

## Instalación desde cero en Windows

### 1. Instalar Python 3.12

Instala una versión 3.12.x desde el sitio oficial de Python y habilita la opción para agregar Python al `PATH`. Comprueba:

```powershell
py -3.12 --version
```

La respuesta debe comenzar con `Python 3.12`.

### 2. Preparar configuración manual

Abre PowerShell en la carpeta `ronda-pilot` y ejecuta:

```powershell
Copy-Item .env.example .env
py -3.12 scripts\check.py
```

`check.py` crea la carpeta `data`, aplica las migraciones pendientes y ejecuta `PRAGMA integrity_check`. Debe terminar con `Resultado: entorno preparado`.

### 3. Crear el usuario individual

La forma recomendada es ejecutar `INICIAR_RONDA.cmd` y crear el acceso desde la pantalla de primera apertura.

Como alternativa administrativa, usa un correo de prueba o el correo destinado al piloto. La contraseña no aparece en pantalla:

```powershell
py -3.12 scripts\bootstrap_user.py --email "usuario@wardos.test" --name "Usuario piloto"
```

La contraseña debe tener al menos 12 caracteres. El script crea una organización sintética, el equipo `Censo individual`, el usuario y sus capacidades. Si el correo ya existe, se detiene sin modificarlo.

### 4. Iniciar Ronda manualmente

```powershell
py -3.12 scripts\run.py
```

Abre `http://127.0.0.1:8042/`. Mantén esa ventana de PowerShell abierta durante la prueba. Para detener el servidor, presiona `Ctrl+C` una vez y espera el mensaje de cierre.

## Instalación en macOS o Linux

Desde la carpeta del proyecto:

```bash
cp .env.example .env
python3.12 scripts/check.py
python3.12 scripts/bootstrap_user.py --email "usuario@wardos.test" --name "Usuario piloto"
python3.12 scripts/run.py
```

Abre `http://127.0.0.1:8042/` y detén con `Ctrl+C`.

## Primera comprobación funcional

1. Inicia sesión.
2. Confirma que el censo esté vacío.
3. Pulsa `Nuevo paciente`.
4. Verifica que todos los campos aparezcan vacíos.
5. Escribe un alias inventado, edad ficticia y tipo de ingreso.
6. Decide si registrar fecha, ubicación, vía clínica y causa; pueden quedar vacías.
7. Marca la confirmación de caso ficticio.
8. Crea el episodio y confirma que queda en `Borrador`.
9. Comprueba que los bloques clínicos muestren estados explícitos de ausencia.
10. Completa algunos campos, guarda y verifica que la versión aumente.
11. Activa el episodio y consulta su historial.
12. Cambia la prioridad. Para `Alta` o `Crítica`, registra un motivo.
13. Abre `Actividad` y verifica los eventos.
14. Crea un encuentro clínico declarando inicio y fin del período; confirma que aparece vacío.
15. Registra solo algunos componentes y deja los restantes con un estado explícito.
16. Guarda el borrador, recarga la página y comprueba que persiste; luego confírmalo.
17. Ingresa dos resultados del mismo analito y unidad; verifica el delta numérico y la ausencia de interpretación clínica automática.
18. Pega un texto con una línea reconocible y otra ambigua; confirma que no aparece ningún resultado hasta seleccionar y confirmar la línea reconocida.
19. Cierra sesión e intenta volver a abrir una URL de API: debe solicitar autenticación.

## Configuración

Variables admitidas en `.env`:

| Variable | Valor por defecto | Regla |
|---|---|---|
| `WARDOS_ENV` | `development` | I0 solo admite `development` o `test`. |
| `WARDOS_HOST` | `127.0.0.1` | Mantener en loopback durante pruebas locales. |
| `WARDOS_PORT` | `8042` | Puerto entre 1 y 65535. |
| `WARDOS_DATABASE_PATH` | `./data/wardos.sqlite3` | Ruta absoluta o relativa a la carpeta del proyecto. |
| `WARDOS_SESSION_HOURS` | `8` | Entre 1 y 24 horas. |
| `WARDOS_COOKIE_SECURE` | `false` | Debe ser `true` cuando exista HTTPS. |

No se aceptan variables de entorno denominadas `production`; la aplicación se detiene para impedir que este cimiento sea presentado como un despliegue clínico.

## Pruebas automáticas

Ejecuta antes de cada cambio:

```powershell
py -3.12 -m compileall -q src scripts tests
py -3.12 -m unittest discover -s tests -v
```

La suite verifica:

- hash y verificación de contraseñas;
- almacenamiento de tokens como digest;
- salud del servidor sin datos clínicos;
- login y creación autenticada;
- rechazo de mutaciones sin CSRF;
- aislamiento entre dos equipos ficticios;
- ausencia de herencia entre pacientes consecutivos;
- obligación de confirmar que el caso es ficticio;
- auditoría dentro del ámbito correcto.
- migración I1 desde cero, reversión de prueba y reaplicación;
- transiciones válidas e inválidas y conservación del historial;
- conflicto de versión sin sobrescritura silenciosa;
- aislamiento de correcciones e historial entre dos equipos ficticios;
- filtros de censo, estados explícitos de ausencia y capacidades requeridas;
- flujo HTTP completo de edición, activación, historial, filtros y conflicto.
- migración I2, reversión en base temporal y reaplicación con integridad;
- estados y transiciones de problemas, objetivos, tareas e interconsultas;
- cierre de tarea con nota opcional y reapertura lógica inmediata;
- dependencias sin ciclos ni cierres automáticos;
- reconciliación itemizada y atómica de pendientes;
- separación de capacidades y aislamiento I2 entre equipos;
- flujo HTTP I2 de extremo a extremo.
- migración I3, reversión en base temporal y reaplicación con integridad;
- encuentros vacíos, borradores persistentes, confirmación, corrección e historial;
- ausencia de herencia del examen físico y aislamiento entre equipos;
- paneles y texto pegado sin resultados antes de la confirmación explícita;
- separación de series por unidad exacta, deltas numéricos y evaluación clínica automática nula;
- flujo HTTP I3 de extremo a extremo.
- I4: visita clínica de cuatro bloques, tratamiento actual, trazabilidad por frase, borradores, correcciones y copia no oficial;
- I5: actividad desde revisión, conflictos legibles y traspaso sin mutación clínica;
- I6: impresión, métricas, restauración, rendimiento y jornada simulada completa;
- I7: biblioteca apagada sin interferencia, ausencia esencial que retiene la recomendación y propuesta que no modifica planes ni tareas.
- ingreso clínico completo como agregado estable del episodio, separado de la evolución diaria, versionado y visible en Modo visita;
- estudios de imagen y procedimientos al lado de la cama con captura mínima, borrador recuperable, confirmación y corrección versionada;
- censo ordenable por prioridad alta, media, baja o sin priorizar, con controles visibles en la tarjeta y dentro del paciente.

Resultado de la compuerta del 2026-09-09: **138 pruebas internas aprobadas** y 0 fallidas, más **52 pasos de navegador aprobados** (26 en escritorio y 26 en tamaño móvil, con Edge). Se verifica el recorrido principal, persistencia, edición humana del SOAP, reintento tras fallo de red y ausencia de herencia entre pacientes. El segundo bloque añade panel/texto pegado y corrección de laboratorio, problemas/objetivos, interconsulta en papel completa y alta/traslado con pendientes. La suite interna incluye perioperatorio y tratamiento refinado. Se mantienen 20 migraciones; la base temporal del recorrido terminó con integridad SQLite `ok`. No equivale a cobertura total ni autoriza datos reales.

Para repetir la evaluación sin tocar el censo habitual, seguir [Autocomprobaciones con pacientes ficticios](docs/AUTOMATED_CHECKS.md). Consultar el [reporte de correcciones y límites del 2026-09-09](../../AUTOCOMPROBACIONES-2026-09-09-REPORTE.md). La comprobación histórica de respaldo/restauración del 2026-08-28 se conserva como antecedente, no como una operación nueva sobre la base del usuario.

Última ampliación: [laboratorio e interconsultas/continuidad](../../BLOQUE-LABORATORIO-CONTINUIDAD-2026-09-09.md).

Consulta `docs/TESTING.md` para la matriz completa, `docs/PERIOPERATIVE_MODULE.md` para perioperatorio y `docs/TREATMENT_REFINEMENT.md` para el contrato del tratamiento refinado.

## Uso desde un celular

La interfaz ya responde a pantallas pequeñas y contiene un manifiesto PWA. Sin embargo, `127.0.0.1` en el teléfono apunta al propio teléfono, no al computador.

Para una prueba real desde celular se necesita un alojamiento HTTPS controlado. No abras el servidor de desarrollo directamente a una red hospitalaria ni cambies `WARDOS_HOST` a `0.0.0.0` sin implementar previamente TLS, proxy seguro, lista de acceso, monitoreo y un plan de incidentes. La simulación móvil inicial puede validarse con las herramientas responsivas del navegador.

## Respaldo y restauración

Con el servidor detenido, el archivo principal es:

```text
data/wardos.sqlite3
```

Para un respaldo del piloto, copia ese archivo a una carpeta protegida y añade fecha/hora al nombre. No copies solo `-wal` o `-shm`. El procedimiento operativo seguro y la comprobación posterior se detallan en `docs/RUNBOOK.md`.

## Principios que el código debe conservar

1. Toda consulta de episodios incluye usuario y equipo.
2. Crear un paciente genera nuevos identificadores de paciente y episodio.
3. Los formularios no contienen valores clínicos por defecto.
4. `null`, cadena vacía y campo ausente se normalizan a ausencia, nunca al texto `None`.
5. La ausencia se muestra como `Sin registrar` o `No evaluado`.
6. Toda mutación clínica u operativa se ejecuta junto con su auditoría en una transacción.
7. Las contraseñas, tokens de sesión y CSRF no se escriben en logs ni auditoría.
8. Las respuestas autenticadas usan `Cache-Control: no-store`.
9. El service worker ignora todas las rutas `/api/`.
10. El entorno continúa bloqueado para datos reales.
11. La biblioteca puede apagarse sin afectar censo, tareas, encuentros, evolución o contingencia.
12. Una evaluación de evidencia nunca escribe el plan, el SOAP ni las tareas y no emite recomendación si faltan datos esenciales.

## Documentación adicional

- `docs/ARCHITECTURE.md`: componentes, contratos y flujo de una solicitud.
- `docs/SECURITY.md`: amenazas, controles, límites y trabajo previo a datos reales.
- `docs/RUNBOOK.md`: operación, respaldo, restauración y respuesta a fallos.
- `docs/TESTING.md`: estrategia y casos verificables.
- `docs/CLINICAL_INTAKE_R1.md`: diseño y contrato reproducible del ingreso clínico, estudios y prioridad de ronda.

## Referencias técnicas primarias

- Python 3.12 `sqlite3`: https://docs.python.org/3.12/library/sqlite3.html
- Python `hashlib.scrypt`: https://docs.python.org/3.12/library/hashlib.html
- Advertencia oficial sobre `http.server`: https://docs.python.org/3.12/library/http.server.html

# Ronda — estado vigente

> **Esta es la única fuente de estado del proyecto.** Los documentos con fecha en el nombre
> (`ESTADO-Y-SIGUIENTES-PASOS-2026-09-09`, `REPORTE-SESION-2026-09-10`,
> `REPORTE-SESION-2026-09-11`, `SESION-A/B/C`,
> `AUTOCOMPROBACIONES`, `BLOQUE-LABORATORIO-CONTINUIDAD`) son **antecedentes fechados**:
> describen lo que era cierto el día que se escribieron y se conservan como historia.
> No los uses para saber si algo está abierto hoy.

## 0. Ronda instalable — en construcción desde el 9 de diciembre de 2026

Decisión: [ADR-006](📁%2010.%20ADR/ADR-006%20-%20Ronda%20instalable%20sin%20servidor.md). Plan: `📁 09. Roadmap/Plan Ronda instalable - diciembre 2026.md`. Meta: usable en sala el 8 de enero de 2027.

El piloto `application/ronda-pilot` quedó **archivado** el 10-12-2026 (etiqueta `piloto-0.9.0`): ya no se prueba en GitHub y las secciones 1–7 siguientes son históricas. La aplicación nueva vive en `app/` y está publicada en https://jorgevillagrareyes-dotcom.github.io/ronda/ (repositorio público desde el 9-12-2026): PWA sin servidor, SQLite en el navegador, base cifrada con PIN, pacientes reales no identificados y estilo de laficha. El piloto `application/ronda-pilot` 0.9.0 se conserva como referencia hasta que `app/` lo iguale; las secciones 1–7 siguientes describen ese piloto.

**Semana 1 (cimientos), 9-12-2026, verificada:**
- PIN, cifrado AES-GCM, bóveda con dos copias anteriores y recuperación automática de una copia dañada, bloqueo a los 5 minutos, respaldo `.ronda` descargable y restaurable, cambio de PIN, borrado total.
- Rechazo de RUT (con dígito verificador) y de número de ficha en todos los campos; aviso si el alias parece nombre y apellido.
- Mi sala con prioridad de un toque y cuatro órdenes; ingreso para cualquier servicio; ficha con datos del ingreso, alta, traslado, anulación, egresados y eliminación.
- Enlaces a laficha: 374 resúmenes indexados, sugeridos según el motivo y con buscador.
- Comprobaciones: `tsc` limpio, 30 pruebas Vitest y recorrido de navegador con 24 comprobaciones en 1440×1000 y 390×844, sin errores de consola.
- Publicada en GitHub Pages; el recorrido también pasa contra la URL publicada (`RONDA_URL=…`) y la app abre sin conexión.

**Semana 2 (gestión), 9-12-2026, publicada:**
- Esquema v2: estado `ENTREGADO`, `problemas`, `pendientes`, `indicaciones`, `plantillas`, `traspasos`. La migración rehace `episodios` con claves foráneas apagadas y `foreign_key_check` al final; probada sobre una base v1 sin perder pacientes ni historial.
- Problemas con plan escrito por el médico (objetivos diarios y plan separado del piloto se fundieron en un campo «plan»), un solo principal, enlace opcional a una página de laficha.
- Pendientes: anotación rápida con Enter, urgente sí/no, fecha y hora opcionales, vencido al terminar el día si no hay hora, cancelar exige motivo; interconsultas por enviar → enviada → respondida con respuesta transcrita. Centro «Pendientes de la sala» y resumen en cada tarjeta.
- Indicaciones: 16 secciones en orden fijo («Protección gástrica» se retiró el 10-12-2026 a pedido de Jorge; lo escrito pasa a «Otros fármacos» con la migración 6), guardado al salir del campo, vaciar borra, día de antibiótico desde la fecha de inicio, enlaces a «Indicaciones al hospitalizado» de laficha, copiar la hoja como texto. Plantillas propias que solo llenan secciones vacías.
- Traspaso entre integrantes: archivo cifrado con un código de 12 caracteres que se dicta en persona; borrador de nota compuesto solo de lo registrado; quien recibe obtiene siempre un paciente nuevo, sin prioridad.
- Comprobaciones: `tsc` limpio, 48 pruebas Vitest, recorrido de navegador con 50 comprobaciones en 1440×1000 y 390×844, sin errores de consola.

**Semana 3, 9-12-2026, publicada:**
- Laboratorio (migración 3): 111 exámenes del piloto con abreviaturas de sala, exámenes propios, unidad editable que queda como predeterminada, registro por búsqueda o texto pegado revisado antes de guardar, último valor con el anterior y curva por examen y unidad. Sin rangos de referencia ni marcas de «alterado».
- Evolución SOAP (migración 4): borrador solo con lo registrado (laboratorio del día, problemas, planes, antibiótico con su día, pendientes); el subjetivo siempre vacío; guardar, corregir con control de versión y copiar.
- Modo visita: paciente por paciente en el orden de la sala, con pendientes, problemas y plan, laboratorio que cambió, antibiótico y evolución del día.
- Estudios y procedimientos (migración 5): solicitado → realizado → informado, informe transcrito, hallazgo relevante marcado por el médico.
- Cirugía condicional: solo aparece si se programa; lista preoperatoria de 8 ítems que registra lo informado (Ronda no declara apto), protocolo, suspensión con motivo y día postoperatorio (día 0 el de la cirugía) en ficha, tarjeta y visita.
- Hoja de sala para imprimir en A4: alias, día, POP, problemas y plan, pendientes con casilla, laboratorio con el anterior, espacio para notas y aviso de destruirla.
- Laboratorio, evoluciones, estudios y cirugías viajan en el traspaso.
- Comprobaciones: `tsc` limpio, 70 pruebas Vitest, recorrido de navegador con 82 comprobaciones en 1440×1000 y 390×844, más PDF de la hoja impresa.
- CI: el recorrido de `app/` dejaba vivo a vite y el trabajo nunca terminaba; corregido (grupo de procesos propio y salida explícita).

**Semana 4, 9-12-2026, publicada (134 comprobaciones aprobadas contra la versión en línea):**
- Accesibilidad: axe-core (WCAG 2.2 A y AA) en 12 pantallas y diálogos, en computador y teléfono, sin barreras; se comprobó que axe detecta un defecto plantado. Los diálogos devuelven el foco al control que los abrió; prueba de teclado con Enter y Escape.
- Seguridad: cuatro botones usaban estilos en línea que la CSP bloqueaba (error de consola y alineación perdida); corregido y cubierto por el recorrido. El traspaso recibido se revalida entero (sin RUT ni ficha, enlaces solo a laficha) y se limita a 25 MB. `npm audit`: 0 vulnerabilidades. Límites conocidos documentados en `app/README.md`.
- Importar pacientes del piloto 0.9.0: **descartado por Jorge el 10-12-2026**. El piloto solo admite pacientes ficticios; mezclarlos con pacientes reales en la sala sería un riesgo.
- Comprobaciones: `tsc` limpio, 71 pruebas Vitest, recorrido de navegador con 134 comprobaciones en 1440×1000 y 390×844.

**Después de la semana 4, 10-12-2026, verificado en local:**
- Borrado automático de egresados (control del ADR-006): alta, anulados y entregados se conservan 5 días desde que salen de la sala y se borran al abrir Ronda el sexto, con todo lo suyo. Plazo elegible en Ajustes (2, 5, 7, 14 o 30 días; 5 por defecto); Egresados muestra la fecha de borrado. Los respaldos ya descargados no cambian.
- Signos vitales (migración 7): PA como 120/80, FC, FR, T°, SatO₂ y oxígeno; solo lo que se tenga; límites que atajan errores de tipeo sin marcar valores alterados. Última toma con la anterior, curvas por parámetro; entran al objetivo de la evolución, a la visita, a la hoja impresa y al traspaso.
- Comprobaciones: `tsc` limpio, 82 pruebas Vitest, recorrido de navegador con 148 comprobaciones en 1440×1000 y 390×844 (axe incluido).

Jorge instaló Ronda en su teléfono el 10-12-2026. **Siguiente:** 5 días de uso real.

---

**Última actualización del piloto:** 11 de septiembre de 2026
**Aplicación:** `application/ronda-pilot`, versión 0.9.0
**Repositorio:** rama `main`, en GitHub como `jorgevillagrareyes-dotcom/ronda`, **privado**
desde el 29-10-2026. Cada envío ejecuta allí las comprobaciones de
`.github/workflows/comprobaciones.yml`.
**Política de datos:** exclusivamente casos ficticios y no identificables. Uso asistencial no autorizado.

---

## 1. Verificación reproducible

Desde `application/ronda-pilot`, doble clic en **`PROBAR_RONDA.cmd`**, o bien:

```powershell
py -3.12 -m compileall -q src scripts tests
py -3.12 -m unittest discover -s tests -q
py -3.12 scripts/browser_checks.py
py -3.12 scripts/browser_checks.py --local-access
py -3.12 scripts/print_preview.py
py -3.12 scripts/visual_regression.py
py -3.12 scripts/check_quality.py
```

Resultado de la última ejecución completa en Windows con Edge real, 11-09-2026:

| Compuerta | Resultado |
| --- | --- |
| Pruebas internas | **213 aprobadas, 0 fallidas** |
| Recorrido de navegador | 66 pasos aprobados (33 en 1440×1000, 33 en 390×844) |
| Acceso directo local | 2 recorridos aprobados |
| Recorrido clínico completo | 10 etapas, **54 interacciones**, sin errores de consola |
| Hoja impresa | estilo aplicado y A4 verificados en navegador real |
| Revisión de diseño | 16 capturas en 1440 y 390 (`scripts/design_review.py`) |
| Comparación visual | 8 pantallas sin diferencias (`scripts/visual_regression.py`) |
| Contrastes | 18 pares aprobados |
| Revisión estática (`ruff`) y seguridad (`bandit`) | limpias |
| Cobertura del dominio (`coverage`) | 78 %, umbral exigido 70 % |
| Rendimiento con 30 pacientes y 6.000 resultados | censo 1,2 ms · visita 6,9 ms · imprimir censo 132 ms |
| Entorno (`scripts/check.py`) | **29 migraciones**, integridad SQLite `ok` |
| Ejecutable | `Ronda.exe`, 9 MB, ejecutado y comprobado |

El entorno de pruebas requiere Python 3.12, Node 20+ y Edge. Node se instala con
`winget install OpenJS.NodeJS.LTS`; `PROBAR_RONDA.cmd` instala la dependencia de
Playwright fijada en `package.json` la primera vez.

Estas cifras verifican recorridos de software con casos ficticios. No validan decisiones
médicas, eficacia clínica, uso institucional ni preparación para datos reales.

---

## 2. Qué está construido

Censo y ciclo del episodio; paciente vacío e ingreso progresivo; problemas, objetivos,
plan humano y pendientes; interconsultas en papel; conciliación de pendientes al alta o
traslado; evolución diaria versionada; laboratorio individual, por panel y por texto pegado,
con unidades y curvas; SOAP trazable con protección de la edición humana; perioperatorio
longitudinal; modo visita; continuidad y traspaso interno; impresión de contingencia;
biblioteca de evidencia desacoplada; recuperación local de contraseña y acceso directo
optativo del piloto local. Desde el 11-09: hoja de indicaciones de dieciséis secciones con grupos de fármacos y día de antibiótico,
cálculos pareados de líquidos, algoritmos diagnósticos y terapéuticos como material de
consulta, indicaciones tipo por patología, traspaso exportar e importar entre equipos, y
`Ronda.exe` para un computador sin Python instalado. **El módulo de tratamiento hospitalario
salió de la interfaz el 11-09**: los medicamentos viven en la hoja de indicaciones.

---

## 2 bis. El producto se llama Ronda

Decisión de Jorge, 10-09-2026. **WardOS era el nombre anterior**; los informes con fecha
en el nombre lo conservan porque registran lo que era cierto ese día.

Se renombró lo visible: la bóveda (`Escritorio\Ronda`), la aplicación
(`application/ronda-pilot`), los lanzadores, el icono, la marca en pantalla y los textos.
**No** se renombraron los identificadores internos —el paquete Python `wardos`, las
variables `WARDOS_*` del `.env` y el archivo `wardos.sqlite3`— porque cambiarlos obligaría
a reescribir tu configuración y arriesgaría la base del piloto sin que se vea nada.
Tampoco se tocaron las migraciones aplicadas.

## 3. Hallazgos abiertos

| Id | Estado | Descripción | Fuente |
| --- | --- | --- | --- |
| H1 | **Cerrado** 10-09 | La confirmación de posible duplicado reenviaba valores anteriores. Hoy relee el formulario al confirmar y bloquea el doble envío. | `public/app.js` |
| H2 | **Cerrado** 10-09 | Reactivar un tratamiento conservaba `ended_at`. Hoy se limpia y el término previo queda en las revisiones. | `src/wardos/composition.py` |
| H3 | **Cerrado** 10-09 | Los formularios sin guardar se perdían al refrescar la ficha. La protección cubre ahora todos los formularios del espacio del paciente, con paso de navegador que lo demuestra. | `public/app.js` |
| H4 | **Cerrado** 10-09 | La hoja impresa se deriva del mismo bundle de composición que la visita. Suma una sección de tratamiento hospitalario activo y procedimientos, y el plan escrito por el profesional encabeza Acción. | `src/wardos/contingency.py` |
| H5 | **Sin efecto** 11-09 | La instantánea de fuentes del SOAP agregaba la fila base del tratamiento y no la suspensión consultada. Con el módulo de tratamiento fuera de la interfaz, el SOAP ya no compone desde esa fuente. El defecto sigue en el código y volvería si el módulo volviera. | `src/wardos/composition.py` |
| H6 | **Cerrado** 11-09 | La hoja impresa se imprimía sin ningún formato: la política declara `style-src 'self'` y bloqueaba el `<style>` incrustado en silencio. El estilo vive ahora en `public/print.css`, servido como archivo. | `src/wardos/contingency.py` |
| H7 | **Cerrado** 11-09 | La banda de alergias de la hoja impresa decía «Sin registrar» aunque el episodio tuviera una alergia documentada: leía un campo que el resumen de composición nunca trajo. Ahora sale del perfil de ingreso, igual que en pantalla. | `src/wardos/contingency.py` |

---

## 4. Bloques de experiencia pendientes

Del relevo del 9 de septiembre, sección 8. El bloque A está cerrado.

| Bloque | Estado | Qué falta |
| --- | --- | --- |
| A · Ficha de foco completo en computador | **Cerrado** | — |
| E · Procedimientos | **Cerrado** | — |
| D · Jerarquía de la ficha | **Cerrado** | Alergias, tratante y problemas activos encabezan la ficha; los problemas abren el trabajo del día. El tratamiento dejó de ser una sección: los medicamentos están en las indicaciones. |
| B · Configuración general | **Cerrado** | Sección global propia con exámenes favoritos, unidades predeterminadas editables y paneles frecuentes. Las preferencias son del usuario dentro de su equipo y no alteran el catálogo. Falta solo el traspaso exportar/importar, que es su propio bloque. |
| C · Laboratorio más rápido | **Cerrado** 11-09 | Búsqueda por nombre cotidiano con selección explícita, unidad automática junto al valor y fecha del día. Los tres perfiles de captura de líquido existen (migración 024) y marcan la muestra de sangre pareada. Ver sección 5 bis. |
| F · Modo visita concreto | **Cerrado** | El contenido y el orden clínico ya existían y están probados. Lo que faltaba era la lectura: los bloques altos fluyen en dos columnas y procedimientos comparte fila con plan y pendientes. La vista pasó de 2.426 a 1.895 px sin reordenar nada. |
| G · Estilo visual | **Cerrado** 11-09 | Cuatro secciones llevadas contra su mesa del lienzo, cada una con captura comparada en 1440 y 390: fundamentos (un solo tema claro, escala tipográfica, foco de 2 px), censo (tarjeta de cuatro datos, control segmentado, barra lateral blanca), modo visita (hoja con versalitas y líneas, no rejilla de cajas) y laboratorio (curva plegada, unidad que dejó de cortarse). Ver sección 5 ter. |
| H · Hoja impresa | **Cerrado** 11-09 | Diseño A4 propio en `public/print.css`: cabecera con la marca, banda de alergias, seis secciones, laboratorio en tabla por grupo clínico y fechas legibles. Encabezado y pie se repiten en cada página con el alias. |
| Traspaso exportar/importar | **Cerrado** 11-09 | Exportar un episodio completo a `.wardos-handoff.json` e importarlo en otro equipo. Tres reglas: nunca sobrescribe ni fusiona —siempre crea un episodio nuevo—; declara qué trajo y qué no (`NOT_IMPORTED`); rechaza todo archivo que no declare «Solo pacientes ficticios». El dueño de cada pendiente no viaja: pasa al usuario que importa. |

---

## 5. Decisión de plataforma

**El teléfono queda fuera del cierre del piloto.** Decisión de Jorge, 10-09-2026: primero se
completa al 100 % la aplicación para computador. La ficha móvil, la navegación móvil y los
33 pasos de navegador a 390×844 se mantienen funcionando y no deben degradarse, pero la
prueba en un teléfono físico —que exige una decisión de alojamiento HTTPS según ADR-005—
se aborda como fase propia posterior.

Corregido el 11-09-2026, porque era un fallo y no una mejora: con la ficha abierta la barra
inferior no respondía —la ficha era modal y se quedaba con todos los toques—, y las
pestañas del paciente ocupaban un cuarto de la pantalla. Sigue faltando en teléfono: gestos
—deslizar para cerrar la ficha— y modo sin conexión real; hoy el service worker guarda la
aplicación, no los datos.

---

## 5 bis. Perfiles de captura de líquidos — fuentes y alcance

Implementados en `migrations/024_fluid_capture_profiles.sql` como **listas de campos para
transcribir un informe que ya llegó**. Ronda no sugiere puncionar y no dice qué pedir.
Desde el 11-09-2026 **sí calcula** las razones pareadas —proteínas y LDH líquido/suero,
gradiente de albúmina, glucosa LCR/sangre— y cita junto a cada una el umbral de su guía.
Calcular no es interpretar: Ronda no declara exudado, trasudado ni hipertensión portal, y
se niega a calcular si las dos muestras no comparten unidad o si la sangre pareada no está
dentro de las 24 horas.

Cada perfil incluye el examen de sangre que se toma junto a la punción, marcado en la
pantalla con la etiqueta «en sangre»: proteínas y LDH séricas en el pleural, albúmina
sérica en el ascítico y glucemia en el LCR. Sin esa muestra pareada la comparación no se
puede hacer después y hay que repetir el procedimiento.

| Líquido | Fuente | Fecha de la fuente | Revisada |
| --- | --- | --- | --- |
| Pleural | British Thoracic Society, *Guideline for pleural disease*, Thorax | 2023 | 11-09-2026 |
| Ascítico | AASLD, *Ascites, SBP and HRS practice guidance*, Hepatology | 2021 | 11-09-2026 |
| LCR | OMS, *Guidelines on meningitis diagnosis, treatment and care* | 2025 | 11-09-2026 |
| LCR | NICE NG240, *Meningitis (bacterial) and meningococcal disease* | 2024 | 11-09-2026 |

**Población:** adultos hospitalizados. **Incertidumbres:** las unidades son las de uso
habitual en Chile y pueden no coincidir con el laboratorio de referencia; el catálogo no
define rangos. **Datos faltantes:** ninguna fuente aquí fija qué pedir en un paciente
concreto. **La decisión clínica es del médico tratante.**

Decidido por Jorge el 11-09-2026: el perfil pleural ofrece también la albúmina pareada, de
modo que el gradiente suero-líquido queda disponible cuando la razón de proteínas cae cerca
del umbral.

---

## 5 ter. Bloque G — cómo se trabajó y qué quedó declarado

Regla que se cumplió en las cuatro secciones: **ningún cambio visual se dio por hecho sin
una captura comparada contra su mesa del lienzo.** Para eso existe
`scripts/design_review.py`: levanta una instancia efímera con un censo sintético de cinco
casos y guarda dieciséis capturas en `data/design-review/`. La suite verde es condición
necesaria, nunca suficiente.

Decisiones de Jorge del 11-09-2026 aplicadas dentro de G, por ser decisiones de estilo:

- Un solo tema, claro. El alto contraste oscuro y su interruptor se retiraron enteros.
- La vista compacta es la única; el panel de filtros del censo se retiró.
- «Mi censo» pasa a llamarse **«Mi sala»**.
- Las secciones del paciente funcionan como acordeón.
- Las etiquetas dejan de repetir «ficticia»: basta la casilla de declaración del final.

**Diferencia declarada entre dos mesas del lienzo:** «Censo» dibuja la barra lateral
blanca y «Main» la dibuja azul oscura. Se implementó blanca, por coherencia con «que quede
en blanco». Es una decisión pendiente de Jorge.

**Consecuencia del acordeón, a conversar:** ya no se pueden tener abiertos a la vez el plan
y los pendientes. El borrador de cada uno se conserva y sigue probado, pero hay que volver
a abrir la sección para verlo.

---

## 5 quáter. Qué cambió el 11 de septiembre, además del bloque G

- **Hoja de indicaciones** (migración 026): catorce secciones en orden fijo, se llena de
  arriba abajo y cada campo se guarda al salir. Lo vacío no se indica y no se imprime.
  No reemplaza `hospital_treatments`, que conserva el medicamento estructurado.
- **Cálculos pareados de líquido**: razones de Light, gradiente de albúmina y razón
  glucosa LCR/sangre, cada una con sus dos orígenes y sus fechas. Ronda calcula y cita el
  umbral de la guía; no concluye.
- **Menú**: Actividad pasa a Configuración; entra Algoritmos. Configuración con cuatro
  subpáginas, incluido Perfil. «Mi censo» es «Mi sala».
- **Algoritmos diagnósticos y terapéuticos**: estructura y dos referencias quirúrgicas de
  ejemplo. Material de consulta que nunca toca la ficha.
- **Traspaso**: exportar un paciente completo a un archivo JSON e importarlo, auditado.
- **Procedimientos**: la tarjeta se lee en una línea; la coordinación previa queda plegada
  y se sigue como pendientes.
- **Ruido retirado**: versión del episodio al abrir la ficha, filtros del censo, vista
  compacta como interruptor, tema oscuro, «Cambios desde mi última revisión» desplegado,
  métricas del piloto dentro del paciente, y el selector de ausencia bajo cada campo lleno.

Ver [INFORME-VALIDACION-2026-09-11.md](INFORME-VALIDACION-2026-09-11.md) para el recorrido
clínico completo, la evaluación de arquitectura, la revisión de seguridad y las
herramientas recomendadas.

---

## 5 sexies. Primer día de uso real — 11 de septiembre de 2026

Jorge usó Ronda un día completo con casos ficticios y volvió con una lista. Es el primer
hallazgo que no vino de una herramienta, y cambió más cosas que cualquier revisión interna.

**Lo que se retiró, y por qué se puede retirar:**

- **El módulo de tratamiento hospitalario completo** —tarjetas, conciliación de medicamentos
  habituales y cursos antimicrobianos— sale de la interfaz. Jorge: «hay que quitar esto de
  tratamiento actual, las indicaciones ya tienen todos los medicamentos». Era la deuda
  declarada en la debilidad 4 del informe, y el piloto la resolvió por el lado que ninguna
  herramienta podía proponer: **borrando uno de los dos registros en vez de puentearlos.**
  Las tablas `hospital_treatments`, `medication_reconciliations` y `antimicrobial_courses`
  siguen en la base con su historial; lo que desapareció es escribir el mismo medicamento
  en dos sitios.
- **Todos los botones de «Ver historial» y «Ver versiones»** de la aplicación. El historial
  se sigue escribiendo y se sigue auditando; lo que se quitó es consultarlo desde la ficha,
  que en la visita nadie hace y ocupaba una línea en cada tarjeta.
- **Las líneas de versión, autor y «Actualizado hace»**, y el estado «Copiado · no
  registrado oficialmente», que Jorge declaró no entender.
- **Los párrafos que explicaban lo que ya se asume.** El único contrato clínico que cambió
  de sitio en vez de desaparecer es el de copiar: ahora se dice al copiar, que es cuando
  importa, y no como línea fija en pantalla.

**Lo que se corrigió:**

| Lo que Jorge vio | Qué era |
| --- | --- |
| «La evaluación diaria se repite varias veces» | Cada día de hospitalización dibujaba su propio formulario completo. Hoy se dibuja uno y los días anteriores se leen plegados |
| «Te había pedido que al abrir una se cerraran las otras; no se cumple» | El identificador de cada sección llevaba su posición delante, y esa posición se corría cuando una sección aún no estaba cargada. Al reconstruir la ficha se abrían dos a la vez. Hoy el identificador sale del título |
| «Cuando añado herida quedan corridos los cuadros» | La tarjeta ponía nombre y controles en la misma fila dentro de media columna: el nombre se quedaba con 120 px y salía cortado. Hoy se apila |
| «Laboratorio y curva: hay muchas pestañas» | Cinco métodos de ingreso y una curva desplegable por examen. Hoy tres métodos —unidades y catálogo se fueron a Configuración, que es su sitio— y las curvas se abren de a una |
| «Estudios e imágenes puede tener su apartado» | Vivía dentro del panel de tratamiento. Hoy es su propia sección |

**Lo que se construyó:**

- **La hoja de indicaciones absorbe los medicamentos**: dieciséis secciones con los fármacos
  agrupados —antibióticos, analgesia, antieméticos, protección gástrica, profilaxis,
  patologías de base— y **fecha de inicio en antibióticos**, que es lo único que permite
  decir «día 3». Sin fecha no hay día: Ronda no lo deduce de cuándo se escribió la línea.
- **Indicaciones tipo por patología**, dentro de Algoritmos. Cada equipo escribe las
  indicaciones que repite siempre y las copia a un paciente con un botón. **Solo escribe en
  secciones vacías**: la plantilla se redactó para una patología, no para este paciente, y
  no puede pisar lo que un profesional ya dictó. Al aplicarla declara qué copió y qué
  respetó. Migración 029.

---

## 5 quinquies. La ronda de correcciones — qué cambió de forma gruesa

El informe de validación enumeró defectos, debilidades y riesgos; después se corrigieron.
Estos seis cambios **tocan mucho archivo** y merecen quedar escritos:

1. **`public/app.js` pasó de 3.800 líneas a 75.** Ahora solo arranca; el contenido vive en
   doce módulos de `public/modules/` —nucleo, etiquetas, sesion, censo, paciente,
   indicaciones, laboratorio, gestion, composicion, perioperatorio, visita, vistas—
   cargados como módulos ES nativos. Sin empaquetador y sin dependencias: ADR-005 intacto.
   Ninguna prueba tuvo que cambiar, que es la señal de que probaban decisiones.
2. **56 `assert` reemplazados por `ensure_present`** en siete módulos de dominio. `python -O`
   los descarta: en esa configuración un valor nulo seguía viaje y fallaba lejos de su
   causa. Ahora falla en el sitio y dice qué faltaba.
3. **Las 78 ramas de enrutado de `server.py` se rehicieron por forma** (`_route_params`).
   Cero rutas por prefijo o sufijo, y una prueba que demuestra que un camino más profundo
   ya no entra donde no debe.
4. **`styles.css` quedó envuelto en capas de cascada** `base, componentes, vistas,
   adaptacion`. El primer intento rompió la aplicación entera por un BOM dentro de la
   primera capa; lo detectó la comparación visual recién escrita, y hay prueba que lo impide.
5. **`ruff` reordenó los imports de todo el proyecto** en un commit propio.
6. **La ficha del teléfono dejó de ser modal**, para que la barra inferior vuelva a
   responder con la ficha abierta.

Además, sin tocar tantos archivos: bloqueo por inactividad a los 30 minutos, límite de
cinco intentos de contraseña, `Ronda.exe` con PyInstaller, y siete herramientas nuevas
enganchadas a `PROBAR_RONDA.cmd`.

---

## 6. Preguntas abiertas que no se cierran por implementación

- Si «Nombre de tratante» debe además reemplazar la responsabilidad de seguimiento en el modelo, o basta con que sea el único campo visible mientras la responsabilidad queda para la colaboración futura. Hoy se implementó lo segundo: un texto escrito por el profesional, sin tocar el historial de traspasos.
- Alcance del archivo de traspaso: un episodio, varios o el censo completo.
- Política de conflicto al importar una copia lógica de un episodio existente.
- Semántica clínica de reactivar frente a finalizar un tratamiento suspendido.
- ~~Si Ronda debe mostrar calculados los criterios de Light, el gradiente suero-ascitis y la
  razón LCR/sangre.~~ **Cerrada por Jorge el 11-09-2026: sí, que los calcule.** Ronda
  muestra la razón con sus dos orígenes, sus fechas y el umbral citado de la guía; no
  concluye si es exudado ni si hay hipertensión portal. Eso lo lee el médico.
- Campos perioperatorios visibles según contexto clínico.
- Alojamiento, colaboración real, acceso externo y cualquier uso con datos reales.

---

## 7. Cómo se abre y dónde vive todo

**Se abre con el acceso directo `Ronda` del escritorio.** Ejecuta
`pyw -3.12 application\ronda-pilot\scripts\app.pyw`: sin consola, servidor dentro del mismo
proceso y ventana propia de Edge en modo aplicación. Cerrar la ventana detiene Ronda.
`ABRIR_COMO_APP.cmd` hace exactamente lo mismo desde la carpeta.

**Para un computador sin Python**, `CREAR_EJECUTABLE.cmd` empaqueta `Ronda.exe` (9 MB) en
`dist`. Ese ejecutable guarda sus datos en `dist\datos\wardos.sqlite3`, **junto al `.exe` y
no dentro de él**: la carpeta se puede copiar entera y los datos viajan con ella.

Todo vive en `C:\Users\jorge\Desktop\Ronda`, que es a la vez **la bóveda de Obsidian y el
repositorio git**. Obsidian muestra las notas `.md`; el código son archivos normales en
`application/ronda-pilot` dentro de esa misma carpeta, y se editan con herramientas de
código, no a través de Obsidian. Los datos del piloto están en
`application/ronda-pilot/data/wardos.sqlite3`, fuera del control de versiones.

---

## 8. Seguridad del piloto — revisión del 11-09-2026

Lo que protege hoy:

- El servidor **solo escucha en 127.0.0.1** y rechaza cualquier `Host` que no sea de
  loopback, lo que cierra el ataque de reenlace de DNS desde una página web abierta.
- Contraseñas con **scrypt**; al iniciar sesión con un correo inexistente igual se verifica
  un hash señuelo, para no delatar qué cuentas existen. **Cinco intentos fallidos bloquean
  el acceso 15 minutos**, y el mensaje no revela si el correo existe.
- **Bloqueo por inactividad a los 30 minutos**: la sesión deja de resolver. No borra nada;
  el usuario vuelve a entrar y su trabajo sigue donde estaba.
- Dos revisores estáticos independientes en cada ejecución: **`ruff`** (incluidas sus reglas
  de seguridad) y **`bandit`**, ambos limpios. Los nombres de tabla que llegan desde una
  ruta se comparan contra una lista blanca.
- Cookie de sesión `HttpOnly` y `SameSite=Strict`, **token CSRF** en cabecera comparado en
  tiempo constante, y validación de `Origin` en toda mutación.
- `Content-Security-Policy` sin `unsafe-inline`: ni scripts ni estilos incrustados. Esto es
  lo que bloqueaba la hoja impresa, y la política se mantuvo: se corrigió la hoja.
- Toda consulta SQL va parametrizada y **acotada al equipo** del usuario. Cada mutación
  escribe su evento de auditoría en la misma transacción.
- `WARDOS_ENV` solo admite `development` o `test`: la aplicación **se niega a arrancar**
  en modo producción. Es el control más fuerte contra un uso asistencial accidental.
- Sin dependencias en tiempo de ejecución: no hay cadena de suministro que vigilar.
  `node_modules` existe solo para las pruebas.

Riesgos asumidos, con nombre:

1. **Acceso directo sin contraseña.** `.env` define `WARDOS_LOCAL_PILOT_USER_ID`, así que
   quien tenga el computador desbloqueado abre Ronda y ve el censo. Es deliberado para
   medir el tiempo de preparación sin fricción, y exige loopback y organización marcada
   como solo-ficticia. Mitigación: bloquear la sesión de Windows. Para desactivarlo, borrar
   esa línea del `.env`.
2. **La base no está cifrada.** `wardos.sqlite3` es un archivo legible por cualquiera que
   tenga acceso al perfil de Windows. Aceptable con casos ficticios; **inaceptable el día
   que alguien escriba un dato real**.
3. **Los datos del piloto siguen en una sola copia.** Desde el 29-10-2026 el código y la
   bóveda tienen copia en GitHub, en un repositorio **privado**. La base del piloto no: está
   excluida por `.gitignore` a propósito, y así debe seguir, porque un repositorio no es
   lugar para datos clínicos aunque sean ficticios. **`RESPALDAR_RONDA.cmd`** deja una copia
   verificada de la base en `application/backups`; para que sea respaldo de verdad, esa
   copia tiene que salir de este disco por otra vía.
4. **El archivo de traspaso viaja sin cifrar.** `.wardos-handoff.json` es texto legible.
   La pantalla lo declara antes de exportar y el archivo exige llevar escrito «Solo
   pacientes ficticios» para poder importarse, pero nada impide copiarlo a otro disco.
5. **El ejecutable deja la base a la vista**, en `datos\wardos.sqlite3` junto al `.exe`.
   Es a propósito: quien lo use tiene que saber cuál es el archivo con los datos.

---

## 9. Límites que no cambian

Ronda no diagnostica, prescribe, firma, aprueba ni ejecuta conductas. No reemplaza la ficha
clínica oficial. El plan escrito por el profesional permanece separado de toda sugerencia.
El SOAP se compone solo desde datos ingresados o confirmados. No existe supervisión formal
dentro de la aplicación. Solo se usan casos ficticios.

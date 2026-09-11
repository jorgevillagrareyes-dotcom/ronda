# Informe de validación · Ronda 0.9 · 11 de septiembre de 2026

Documento fechado: describe lo que era cierto ese día. El estado vigente vive en
[ESTADO-VIGENTE.md](ESTADO-VIGENTE.md).

Escrito después de ejecutar toda la comprobación disponible y de recorrer la aplicación
completa con un caso clínico simulado, etapa por etapa.

---

## 1. Qué se ejecutó y qué salió

| Comprobación | Resultado |
| --- | --- |
| Pruebas internas (`python -m unittest discover -s tests`) | **178 aprobadas, 0 fallidas** |
| Recorrido de navegador real (Edge, 1440×1000 y 390×844) | **66 pasos aprobados** |
| Acceso directo local | **2 recorridos aprobados** |
| Recorrido clínico completo de un día | **10 etapas, 60 interacciones, 0 errores de consola** |
| Contrastes de color | **18 pares aprobados**, mínimo 4,5:1 |
| Migraciones y base | **26 migraciones**, `PRAGMA integrity_check` = `ok` |
| Hoja impresa A4 | **66 reglas aplicadas**, 794 px de ancho, verificada en navegador |
| Revisión de diseño | **16 capturas** en 1440 y 390 comparadas contra el lienzo |

Ninguna de estas cifras se copió de un documento: todas salieron de ejecutar los comandos
ese día.

---

## 2. El caso clínico simulado, etapa por etapa

Paciente ficticio **SIM-CIR-01**, 64 años, colecistitis aguda litiásica, sobre una base
vacía y todo hecho por la interfaz. La herramienta es `scripts/clinical_walkthrough.py`;
las capturas quedan en `data/recorrido-clinico/`.

| Etapa | Interacciones | Observación |
| --- | --- | --- |
| Abrir la aplicación | 0 | Acceso directo, sin contraseña, censo a la vista |
| Ingresar un paciente nuevo | 9 | Siete campos más la casilla de declaración |
| Completar el ingreso clínico | 12 | El más largo; ver hallazgo 3 |
| Registrar el problema principal | 4 | |
| **Dictar ocho indicaciones** | **9** | Poco más de una interacción por indicación |
| Registrar tres exámenes | 13 | **4,3 por examen**; ver hallazgo 1 |
| Evolucionar y confirmar el encuentro | 4 | El SOAP se compone solo al confirmar |
| Dejar plan y pendiente | 6 | |
| Leer Modo visita | 1 | |
| Volver a la sala y revisar pendientes | 2 | |
| **Total** | **60** | Un día completo de un paciente |

### Defectos que encontró el recorrido y que ya se corrigieron

1. **Guardar una indicación recargaba la ficha entera.** Catorce secciones eran catorce
   reconstrucciones del espacio del paciente. Una de ellas alcanzó a reemplazar el campo
   siguiente mientras se escribía y ese guardado **se perdía**. Corregido: el estado se
   actualiza en memoria y Modo visita se refresca solo si está a la vista. La etapa bajó
   de 3,9 s a 1,5 s.
2. **Los avisos se apilaban hasta tapar media pantalla.** Siete avisos sobre el contenido
   al trabajar rápido. Corregido: se conservan los tres últimos, y el que trae una acción
   para deshacer nunca se descarta.
3. **Guardar una indicación no avisaba nada.** Corregido: la etiqueta de la fila se marca
   un segundo y vuelve.

### Fricciones que quedan, en orden de costo

1. **Registrar un examen cuesta 4,3 interacciones.** Escribir el nombre, elegir en la
   lista, escribir el valor, enviar. Para un hemograma completo son más de treinta.
   *Cómo mejorarlo:* el ingreso por panel ya existe y resuelve esto —un panel de doce
   exámenes son doce campos y un envío—, pero está en la segunda pestaña y no se ofrece
   primero. Invertir el orden: panel arriba, examen individual abajo.
2. **El ingreso clínico son 12 interacciones para siete campos.** El formulario es largo y
   tiene cuarenta campos posibles. Está bien que sea largo —es el ingreso—, pero conviene
   que la primera pantalla tenga solo lo que se llena siempre y el resto quede plegado.
3. **Las alergias exigen elegir un estado antes de poder escribir.** Es correcto
   clínicamente —distingue «no registrado» de «niega»— pero sorprende la primera vez.
4. **Dos fuentes para el antibiótico.** Se escribe en la indicación y, para que Modo visita
   cuente los días de antimicrobiano, hay que registrarlo además como curso antimicrobiano.
   Hoy la visita dice «Días de antimicrobiano: Sin registrar» aunque la indicación los
   tenga. **Es la deuda más importante que deja el cambio de hoy.**

---

## 3. Estado por plataforma

### Computador — la aplicación principal

**Listo:** censo, ficha completa con cuatro pestañas, ingreso clínico versionado,
problemas, objetivos, plan, pendientes, interconsultas, encuentros y SOAP automático,
laboratorio por tres vías con 111 exámenes y 16 paneles, curvas, cálculos pareados de
líquidos, indicaciones, procedimientos, imágenes, Modo visita, hoja impresa A4,
traspaso por exportación, configuración con subpáginas, algoritmos y estado del piloto.

**Falta para la beta:**
- Importar un paciente exportado (hoy solo se exporta).
- H5: la instantánea del SOAP no refleja una suspensión de tratamiento consultada.
- Unificar el antibiótico entre indicación y curso antimicrobiano (fricción 4).
- Ofrecer el panel antes que el examen individual (fricción 1).
- Empaquetar como ejecutable con ventana propia.

### Teléfono — adaptación, no producto aparte

**Listo:** censo en una columna, ficha como diálogo a pantalla completa, barra inferior de
cinco destinos, formularios en una columna, altura mínima de toque respetada, visita
legible, hoja impresa que no depende del tamaño de pantalla.

**Falta:**
- La barra de pestañas del paciente ocupa dos filas y queda fija: con la cabecera, el
  25 % de la pantalla es estructura antes de ver contenido.
- Con la ficha abierta, la barra inferior no responde: el diálogo es modal en teléfono.
  En computador ya se corrigió; en teléfono hay que cerrar la ficha primero.
- No hay gestos: todo es toque. Deslizar para cerrar la ficha sería lo natural.
- Sin modo sin conexión real: el service worker cachea la aplicación, no los datos.

---

## 4. Evaluación de arquitectura

### Fortalezas

1. **Cero dependencias en tiempo de ejecución.** Python 3.12 estándar y SQLite. No hay
   cadena de suministro que auditar, ni actualizaciones que rompan, ni versiones que
   alinear. Para software clínico local esto vale más de lo que parece.
2. **Un módulo por dominio, con la misma forma.** `repository`, `management`, `clinical`,
   `composition`, `indications`, `perioperative`, `continuity`, `contingency`. Todos
   exponen `get_*_bundle` y funciones de escritura que reciben `(connection, principal,
   payload, request_id)`. Agregar indicaciones hoy costó poco porque la forma ya existía.
3. **Versión optimista en todo lo que se corrige.** Guardar con una versión vieja falla en
   vez de pisar. Está probado en cada módulo.
4. **Auditoría en la misma transacción que el cambio.** No hay forma de que un cambio
   quede sin su registro: si falla el registro, falla el cambio.
5. **Migraciones hacia adelante con reversa probada.** 26 migraciones, cada una con su
   `.down.sql` y una prueba que lo ejecuta.
6. **Las pruebas prueban decisiones, no implementación.** «El perfil incluye la muestra de
   sangre pareada», «los algoritmos nunca tocan la ficha», «la hoja no se copia del día
   anterior». Eso sobrevive a una refactorización.

### Debilidades

1. **`public/app.js` tiene 3.600 líneas en un solo archivo.** Es el problema estructural
   más serio. No hay módulos, no hay componentes, y el renderizado es concatenación de
   cadenas con `innerHTML`. Funciona y es rápido, pero cada cambio obliga a leer mucho
   para no romper algo lejano.
   *Cómo mejorarlo:* dividir en módulos ES (`census.js`, `patient.js`, `lab.js`,
   `indications.js`, `visit.js`) con `<script type="module">`. No requiere compilación ni
   dependencias y respeta ADR-005. Es media sesión de trabajo y paga para siempre.
2. **`server.py` enruta con una cadena de `if` sobre el camino.** Ya son más de sesenta
   ramas. Es legible pero frágil: el orden importa y un `endswith` puede capturar de más.
   *Cómo mejorarlo:* una tabla de rutas con expresiones regulares y el método, recorrida
   en orden explícito.
3. **`styles.css` tiene 1.800 líneas sin capas.** Hoy los conflictos de especificidad se
   resuelven leyendo. *Cómo mejorarlo:* `@layer base, componentes, vistas, utilidades`.
   Es CSS estándar, sin herramientas.
4. **Dos fuentes para el tratamiento** (indicaciones y `hospital_treatments`). Decisión
   consciente de hoy para no destruir el cálculo de días de antimicrobiano, pero no puede
   quedar así: hay que decidir cuál manda.
5. **El renderizado reconstruye la ficha entera ante cualquier cambio.** Ya causó un
   defecto real. Está mitigado donde dolía; el patrón sigue.
6. **No hay pruebas de rendimiento con volumen.** El piloto son 3 pacientes. Con 30
   pacientes y 200 resultados cada uno, nadie ha medido.

---

## 5. Seguridad

Revisado el 11-09-2026 sobre el código completo, incluido lo agregado ese día.

| Aspecto | Estado |
| --- | --- |
| Contraseñas | `scrypt` con sal por usuario; nunca en claro, nunca en registros |
| Sesiones | Token aleatorio, **almacenado como digest**; cookie `HttpOnly`, `SameSite=Strict`, `Secure` cuando hay TLS |
| CSRF | Token exigido en **toda** mutación, comparado con `compare_digest` |
| Origen | Validado en cada mutación; se rechaza un origen remoto y el cuerpo se drena antes de responder |
| Inyección SQL | **Cero** consultas con datos interpolados. Las tres consultas con `f-string` interpolan solo constantes validadas contra listas fijas |
| XSS | **Cero** interpolaciones directas en `innerHTML`; todo pasa por `escapeHtml` |
| Cabeceras | CSP `default-src 'self'` sin `unsafe-inline`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restrictiva |
| Aislamiento por equipo | Toda consulta filtra por `team_id` y membresía activa. Probado en cada módulo, incluido el de indicaciones agregado hoy |
| Auditoría | Cada cambio material, en la misma transacción. Incluye exportar un paciente |
| Superficie externa | Ninguna: sin dependencias, sin telemetría, sin red saliente |

### Riesgos que permanecen, con su mitigación

1. **La base no está cifrada en reposo.** Cualquiera con acceso al archivo la lee.
   *Mitigación actual:* solo datos ficticios. *Para datos reales:* cifrado de disco del
   sistema operativo como requisito, no como opción.
2. **El acceso local de piloto entra sin contraseña.** Es deliberado y está declarado en
   pantalla. *Mitigación:* solo se activa con una variable de entorno explícita, y la
   pantalla lo dice en todo momento.
3. **Sin bloqueo por inactividad.** La sesión dura lo configurado sin pedir nada.
4. **Sin límite de intentos de contraseña.** En una aplicación local el riesgo es bajo,
   pero es una línea de código.
5. **La exportación produce un archivo sin cifrar.** Queda declarado en pantalla.

---

## 6. Herramientas que convendría incorporar

En orden de beneficio por esfuerzo, y todas compatibles con ADR-005 (sin dependencias en
tiempo de ejecución: estas son de desarrollo).

1. **`ruff`** — linter y formateador de Python. Encuentra importaciones muertas, variables
   sin uso y errores reales antes de ejecutar. Un comando, sin configuración.
2. **`playwright test`** como marco, en vez de los `.cjs` a mano. Ya usamos Playwright;
   el marco da reintentos, informe HTML, capturas automáticas al fallar y ejecución en
   paralelo. Los recorridos actuales se migran casi tal cual.
3. **Comparación visual de capturas** (`toHaveScreenshot` de Playwright). Hoy comparo
   mirando; eso no escala y depende de que yo mire. Con una referencia por pantalla, un
   cambio visual no intencionado falla solo.
4. **`coverage.py`** — saber qué ramas no prueba nadie. Con 178 pruebas conviene saber
   dónde no llegan.
5. **`bandit`** o `ruff` con las reglas de seguridad — revisión estática de seguridad en
   cada cambio, no una vez al mes.
6. **Un ejecutable**: `PyInstaller` para empaquetar, y `pywebview` si se quiere ventana
   propia sin barra de navegador. Es el único punto donde entra una dependencia, y solo
   de empaquetado.
7. **GitHub Actions** cuando el repositorio tenga remoto: ejecutar todo esto en cada
   commit en vez de recordarlo.

---

## 7. Lo que recomiendo hacer en la próxima sesión

1. Unificar antibiótico entre indicación y curso antimicrobiano (deuda de hoy).
2. Ofrecer el panel de laboratorio antes que el examen individual (–70 % de interacciones
   en la etapa más cara).
3. Importar un paciente exportado, que cierra el traspaso.
4. Dividir `app.js` en módulos ES.
5. Empaquetar el ejecutable.

Después de eso, la aplicación está en forma beta: funcional y corrigiendo detalles.

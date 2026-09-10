# Ronda — estado vigente

> **Esta es la única fuente de estado del proyecto.** Los documentos con fecha en el nombre
> (`ESTADO-Y-SIGUIENTES-PASOS-2026-09-09`, `REPORTE-SESION-2026-09-10`, `SESION-A/B/C`,
> `AUTOCOMPROBACIONES`, `BLOQUE-LABORATORIO-CONTINUIDAD`) son **antecedentes fechados**:
> describen lo que era cierto el día que se escribieron y se conservan como historia.
> No los uses para saber si algo está abierto hoy.

**Última actualización:** 10 de septiembre de 2026
**Aplicación:** `application/ronda-pilot`, versión 0.9.0
**Repositorio:** rama `main`
**Política de datos:** exclusivamente casos ficticios y no identificables. Uso asistencial no autorizado.

---

## 1. Verificación reproducible

Desde `application/ronda-pilot`, doble clic en **`PROBAR_RONDA.cmd`**, o bien:

```powershell
py -3.12 -m compileall -q src scripts tests
py -3.12 -m unittest discover -s tests -q
py -3.12 scripts/browser_checks.py
py -3.12 scripts/browser_checks.py --local-access
```

Resultado de la última ejecución completa en Windows con Edge real, 10-09-2026:

| Compuerta | Resultado |
| --- | --- |
| Pruebas internas | 154 aprobadas, 0 fallidas |
| Recorrido de navegador | 60 pasos aprobados (30 en 1440×1000, 30 en 390×844) |
| Acceso directo local | 2 recorridos aprobados |
| Contrastes | 14 pares aprobados |
| Entorno (`scripts/check.py`) | 21 migraciones, integridad SQLite `ok` |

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
con unidades y curvas; SOAP trazable con protección de la edición humana; tratamiento
hospitalario con categorías, conciliación, suspensiones y condicionales; perioperatorio
longitudinal; modo visita; continuidad y traspaso interno; impresión de contingencia;
biblioteca de evidencia desacoplada; recuperación local de contraseña y acceso directo
optativo del piloto local.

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
| H5 | **Abierto** | La instantánea de fuentes del SOAP agrega la fila base del tratamiento, no la suspensión consultada. El historial del tratamiento sí la conserva. | `src/wardos/composition.py` |

---

## 4. Bloques de experiencia pendientes

Del relevo del 9 de septiembre, sección 8. El bloque A está cerrado.

| Bloque | Estado | Qué falta |
| --- | --- | --- |
| A · Ficha de foco completo en computador | **Cerrado** | — |
| E · Procedimientos | **Cerrado** | — |
| D · Jerarquía de la ficha | **Cerrado** | Alergias, tratante y problemas activos encabezan la ficha; los problemas abren el trabajo del día. Pendiente aparte: compactar objetivos, plan y tratamiento. |
| B · Configuración general | **Cerrado** | Sección global propia con exámenes favoritos, unidades predeterminadas editables y paneles frecuentes. Las preferencias son del usuario dentro de su equipo y no alteran el catálogo. Falta solo el traspaso exportar/importar, que es su propio bloque. |
| C · Laboratorio más rápido | Casi cerrado | La búsqueda por nombre cotidiano con selección explícita, la unidad automática junto al valor y la fecha del día **ya están implementadas y probadas** en navegador. Falta solo definir los perfiles de captura de líquido pleural, ascítico y LCR, que son contenido clínico y requieren decisión de Jorge con su fuente y fecha de revisión. |
| F · Modo visita concreto | **Cerrado** | El contenido y el orden clínico ya existían y están probados. Lo que faltaba era la lectura: los bloques altos fluyen en dos columnas y procedimientos comparte fila con plan y pendientes. La vista pasó de 2.426 a 1.895 px sin reordenar nada. |
| G · Estilo visual | Parcial | Los tokens visuales ya se reescribieron y los contrastes pasan. Falta el pulido de espaciado y densidad. |
| Traspaso exportar/importar | Pendiente | Paquete `.wardos-handoff.json` validado, con vista previa y transaccional. |

---

## 5. Decisión de plataforma

**El teléfono queda fuera del cierre del piloto.** Decisión de Jorge, 10-09-2026: primero se
completa al 100 % la aplicación para computador. La ficha móvil, la navegación móvil y los
27 pasos de navegador a 390×844 se mantienen funcionando y no deben degradarse, pero la
prueba en un teléfono físico —que exige una decisión de alojamiento HTTPS según ADR-005—
se aborda como fase propia posterior.

---

## 6. Preguntas abiertas que no se cierran por implementación

- Si «Nombre de tratante» debe además reemplazar la responsabilidad de seguimiento en el modelo, o basta con que sea el único campo visible mientras la responsabilidad queda para la colaboración futura. Hoy se implementó lo segundo: un texto escrito por el profesional, sin tocar el historial de traspasos.
- Alcance del archivo de traspaso: un episodio, varios o el censo completo.
- Política de conflicto al importar una copia lógica de un episodio existente.
- Semántica clínica de reactivar frente a finalizar un tratamiento suspendido.
- Catálogo clínico e interpretación de los paneles de pleura, ascitis y LCR.
- Campos perioperatorios visibles según contexto clínico.
- Alojamiento, colaboración real, acceso externo y cualquier uso con datos reales.

---

## 7. Límites que no cambian

Ronda no diagnostica, prescribe, firma, aprueba ni ejecuta conductas. No reemplaza la ficha
clínica oficial. El plan escrito por el profesional permanece separado de toda sugerencia.
El SOAP se compone solo desde datos ingresados o confirmados. No existe supervisión formal
dentro de la aplicación. Solo se usan casos ficticios.

# Autocomprobaciones con pacientes ficticios

Actualización: 2026-09-09. Estas pruebas verifican comportamiento del software; no validan decisiones médicas, eficacia clínica ni aptitud para datos reales.

## Ejecutar desde cero

Trabajar en `application/wardos-pilot`, no en DesignLab. Requisitos: Python 3.12, Node.js 20 o posterior y Microsoft Edge instalado. La ejecución comprobada usó Playwright 1.62.1 y Edge 152 en Windows. No se necesita Figma, cuenta externa ni un servidor WardOS abierto.

```powershell
# Una vez: instala la dependencia de desarrollo fijada en package.json.
npm install

# Antes de modificar el código y nuevamente al terminar:
py -3.12 -m unittest discover -s tests -q

# Recorrido real por formularios y botones:
py -3.12 scripts/browser_checks.py
```

Si Python o Node no están en PATH, se puede invocar Python por su ruta absoluta y establecer `WARDOS_TEST_NODE` con la ruta de Node. Si Playwright ya está en un directorio compartido, `NODE_PATH` puede apuntar al directorio `node_modules` correspondiente; en esta sesión se utilizó el runtime disponible sin ejecutar `npm install`. `WARDOS_TEST_CHANNEL=chrome` permite escoger Chrome instalado, aunque esta sesión solo verificó Edge.

El lanzador crea la configuración directamente: **no carga `.env`, no usa la base habitual y no conecta al puerto 8044/8046**. Inicia un servidor en loopback con puerto libre y una base SQLite temporal, aplica las migraciones y crea un usuario exclusivamente sintético. Después ejecuta el navegador con perfiles nuevos, sin utilizar sesiones del usuario. Bloquea peticiones de la página hacia otros orígenes, comprueba integridad SQLite y cierra servidor/base temporal al terminar, también ante errores. No ejecutar directamente `workflow.cjs` contra una instancia de trabajo.

## Resultados y criterio de aprobación

- Las pruebas internas terminan en `OK`; cualquier error produce salida distinta de cero.
- El recorrido de navegador termina con 52 pasos `PASS`: 26 por cada tamaño, 1440 × 1000 y 390 × 844.
- Son pasos encadenados: un fallo impide ejecutar los pasos posteriores de ese tamaño. No se deben contar los pasos omitidos como aprobados.
- `test-results/browser/results.json` registra pasos, estado y duración. Los tiempos son de automatización, **no tiempos de usabilidad humana**.
- `visit-1440.png` y `visit-390.png` permiten inspeccionar la visita en el área visible. Ante un fallo se conserva una captura y HTML para diagnóstico.
- Los artefactos contienen solo datos inventados y no se versionan. Se sobrescriben al repetir; un archivo de fallo antiguo puede permanecer tras una ejecución exitosa: consultar siempre fecha y `results.json`.
- Un fallo de red y la ausencia de cookie se provocan intencionalmente; el éxito exige conservar los campos/reintentar o volver al acceso y recuperar el caso guardado, respectivamente.

Las escrituras del recorrido se realizan por la interfaz. Algunas comprobaciones posteriores leen la API autenticada para confirmar persistencia e historial. Las esperas usan respuestas del servidor, sustitución del formulario y aserciones reintentables, no pausas fijas que oculten carreras.

## Cobertura del recorrido

| Paso | Comprobación en ambos tamaños |
| --- | --- |
| 1 | Acceso y paciente nuevo vacío, sin motivo inventado |
| 2 | Ingreso persistido y prioridad; vía urgente en escritorio, electiva en tamaño móvil |
| 3 | Evolución confirmada y composición de SOAP |
| 4 | Búsqueda de examen, selección explícita, unidad predeterminada y fecha automática; se añade examen al catálogo si falta |
| 5 | Imagen con hallazgo explícito persistido |
| 6 | Edición humana de las cuatro secciones SOAP |
| 7 | Dispositivo y curso antimicrobiano registrados explícitamente |
| 8 | Tratamiento condicional sin deducción desde el plan |
| 9 | Aviso de duplicación, corrección de dosis después del aviso y doble clic sin doble alta |
| 10 | Borradores de tratamiento y conciliación conservados al cambiar prioridad |
| 11 | Error de red: campos conservados y reintento exitoso |
| 12 | Plan, pendiente, tratamiento y hallazgo de imagen visibles en visita |
| 13 | Suspensión y reanudación con historial conservado |
| 14 | Perioperatorio mínimo explícito y visible en visita |
| 15 | Cierre de pendiente con historial |
| 16 | Recarga sin pérdida de SOAP editado; sin excepciones de página ni desborde horizontal; ficha móvil ocupa el alto visible |
| 17 | Sesión ausente: acceso y recuperación del caso guardado |
| 18 | Segundo paciente sin heredar ingreso, tratamiento ni SOAP |
| 19 | Panel guardado sin resultados y recuperable tras recarga |
| 20 | Confirmación del panel con la última edición escrita, unidad visible y fecha |
| 21 | Corrección de resultado sin pérdida de fecha; dos versiones conservadas |
| 22 | Texto pegado: ambigüedad visible, ninguna escritura antes de confirmar y solo la línea elegida se registra |
| 23 | Problema y objetivo escritos por el usuario, visible en visita |
| 24 | Interconsulta en papel entregada sigue pendiente y no tiene respuesta inferida |
| 25 | Recepción, evaluación, respuesta revisada y cierre; historial de ocho versiones visible/ocultable |
| 26 | Alta en escritorio / traslado en tamaño móvil: mantener un pendiente y cancelar otro sin eliminar ninguno; retorno a Activo desde traslado sin conciliación repetida |

Las 138 pruebas internas incluyen contratos y escenarios HTTP adicionales de autenticación, aislamiento, migraciones, versionado, clínica, gestión, continuidad, perioperatorio y tratamiento. El primer bloque añadió cuatro (reactivación de tratamiento, fechas, aislamiento y ráfaga de lecturas), además de ampliar la trazabilidad del SOAP suspendido. El segundo añadió cuatro (confirmación del panel con campos actuales, reversión íntegra ante una línea inválida, rechazo de conciliación duplicada y confirmación al cancelar una tarea crítica), además de ampliar el historial de interconsulta.

## Límites y próxima ampliación

No equivale a probar todas las funciones o combinaciones. El segundo bloque cubre un panel, una corrección, selección parcial de texto y un recorrido completo de interconsulta. Siguen pendientes otros paneles/unidades, corrección y resolución de problemas/objetivos, rechazo/cancelación/no realización de interconsultas desde todas sus etapas, ajustes completos, impresión, todos los estados perioperatorios y accesibilidad de teclado. El tamaño móvil es una ventana de Edge de escritorio: no reemplaza pruebas en teléfono físico, teclado virtual, instalación PWA o navegador móvil.

La protección nueva de texto no enviado cubre **tratamiento y conciliación durante actualizaciones de pantalla del mismo paciente**. No promete recuperar esos campos tras recargar el navegador, cerrar sesión o cambiar de paciente. Debe pulsarse Registrar/Guardar. Otros módulos mantienen sus mecanismos previos; una protección transversal sigue pendiente.

El servidor sigue siendo de simulación local. Ampliar su cola de conexiones no es una prueba de carga ni preparación para producción. Las comparaciones de duplicados siguen basadas en nombre normalizado y tipo: no detectan interacciones ni equivalencias farmacológicas.

Referencias de implementación: [aserciones reintentables de Playwright](https://playwright.dev/docs/test-assertions) y [navegadores/canales admitidos](https://playwright.dev/docs/browsers).

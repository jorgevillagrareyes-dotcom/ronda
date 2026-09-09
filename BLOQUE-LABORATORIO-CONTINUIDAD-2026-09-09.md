# WardOS — laboratorio ampliado e interconsultas/continuidad

Fecha: 2026-09-09. Continuación de `AUTOCOMPROBACIONES-2026-09-09-REPORTE.md`.

Implementación y pruebas guardadas en el commit local `3014577`.

## Resultado final verificado

| Compuerta | Resultado |
| --- | --- |
| Suite interna antes de editar | 134 aprobadas, 0 fallidas |
| Suite interna final | 138 aprobadas, 0 fallidas; 79,908 segundos |
| Navegador Edge | 52 pasos aprobados, 0 fallidos: 26 por tamaño de pantalla |
| Incremento de este bloque | 4 pruebas internas y 16 pasos de navegador |
| Base temporal | Comprobación de integridad SQLite `ok` al finalizar |
| Revisiones adicionales | Sintaxis JavaScript, compilación Python y revisión de espacios del cambio sin errores |

Ejecución final del navegador: `2026-09-09T13:00:34Z`. Los pasos son encadenados, no 52 pruebas independientes. Los fallos iniciales descritos abajo se reprodujeron antes de corregirse; no quedan pruebas rojas en la ejecución final.

## Alcance y aislamiento

Se trabaja sobre la aplicación funcional `application/wardos-pilot`, no sobre DesignLab (puerto 8044). Cada ejecución utiliza una base temporal nueva, un puerto local libre y perfiles nuevos de Edge. No se ha modificado el censo habitual ni utilizado datos de pacientes reales. El servidor temporal se cierra al terminar.

El bloque amplía la evaluación a laboratorio por panel/texto pegado y correcciones, problemas/objetivos, interconsultas en papel y destino de pendientes al alta o traslado. No se cambia la visión de WardOS: gestión y continuidad; no diagnóstico, prescripción ni firma obligatoria.

## Problemas reproducidos y cambios

### 1. Panel: confirmar los valores que realmente están escritos

La prueba guardó 12,3 en un borrador, lo cambió a 13,7 sin pulsar Guardar otra vez y confirmó. Antes de corregir, se registraba **12,3**, tanto en escritorio como en ventana móvil.

Ahora el botón de confirmación envía los campos actuales. El servidor guarda esa revisión y crea los resultados en una única transacción. Si una línea contiene un valor inválido, se revierten las escrituras del panel y todos sus resultados. El control de versión sigue rechazando reintentos obsoletos; los clientes anteriores que confirman un borrador ya guardado siguen siendo compatibles.

El botón Guardar panel mantiene su utilidad: permite persistir un borrador sin crear resultados. Las líneas vacías no producen resultados. Las unidades predeterminadas se muestran en los campos del panel antes de confirmar, usando las preferencias disponibles del usuario.

### 2. Fecha sin hora: no perderla al corregir

La prueba detectó que una corrección de valor convertía la fecha `2026-09-09` en `null`: el campo anterior solo admitía fecha y hora combinadas.

Se separan fecha y hora opcional en correcciones, paneles y confirmación de texto pegado. Los registros nuevos muestran el día actual; una corrección conserva la fecha existente. Si no se modifican los campos de tiempo, se conserva el valor original completo, sin recortar segundos o zona horaria que ya estuvieran registrados. No se asigna una hora ficticia.

### 3. Interconsulta: conservar la respuesta y mostrar versiones

El flujo entregada → recibida → pendiente de evaluación → respuesta disponible → revisada → cerrada reveló que, al llegar al cierre, el formulario enviaba una respuesta vacía y obligaba a transcribirla otra vez.

Ahora conserva la respuesta guardada en el formulario y la muestra en la tarjeta, incluso después de cerrar. El historial de la tarea incorpora también las revisiones específicas de la interconsulta, filtradas por equipo; un apartado desplegable permite consultarlas y ocultarlas. La entrega del papel sigue sin equivaler a recepción de respuesta ni cierre.

La prueba elige explícitamente un responsable de seguimiento. Una primera ejecución omitía esa selección y encontró el rechazo esperado al activar una tarea sin responsable; se corrigió la preparación de la prueba, no se eliminó esa validación del producto.

### 4. Alta/traslado: destino inequívoco de cada pendiente

Se rechazan entradas repetidas de una misma tarea dentro de una conciliación: antes, dos destinos contradictorios podían reducirse silenciosamente al último. Se mantiene la exigencia de confirmación reforzada al cancelar una tarea crítica.

El recorrido de escritorio da de alta un episodio manteniendo un pendiente con responsable y cancelando otro con motivo. El recorrido móvil utiliza el estado existente **TRANSFER (En traslado)**, no un estado terminal inventado. Se comprueba que se conservan ambos registros y sus decisiones en el historial.

Se corrige además una exigencia redundante del formulario: volver desde traslado a Activo ya no muestra ni exige notas de conciliación. La API ya tenía ese comportamiento; se alinea la interfaz. El recorrido verifica el retorno y que no se añadan decisiones de conciliación extra.

## Comprobaciones nuevas

Cuatro pruebas internas nuevas:

- confirmar panel con los campos actuales, fecha, revisiones y rechazo de reintento obsoleto;
- fallo de una línea: ningún resultado parcial y borrador original intacto;
- rechazo de tareas repetidas en conciliación;
- cancelación de tarea crítica exige confirmación explícita.

Además, se amplía una prueba de interconsulta para exigir sus ocho revisiones, estado final y respuesta; se ajusta la comprobación estática al nuevo par de campos fecha/hora.

El navegador añade ocho pasos por tamaño al recorrido anterior: panel persistente; confirmación de la última edición; corrección con fecha/historial; texto pegado con selección parcial; problema/objetivo explícitos; interconsulta entregada aún pendiente; interconsulta revisada/cerrada con historial; alta o traslado con pendientes reconciliados.

Los resultados finales y la forma de repetirlos se consignan en [la guía de autocomprobaciones](application/wardos-pilot/docs/AUTOMATED_CHECKS.md). Los artefactos de la ejecución están en `application/wardos-pilot/test-results/browser/`. Son tiempos de automatización, no métricas de usabilidad humana.

## Lo que no queda certificado

- No se cubren todas las combinaciones de paneles, unidades, correcciones o estados de interconsulta; se verifica un recorrido completo y casos de error concretos.
- La protección transversal de formularios no guardados sigue pendiente. Los borradores de panel explícitamente guardados se recuperan; no se promete recuperar texto no enviado al cerrar sesión o cambiar de paciente.
- La ventana móvil de Edge no sustituye un teléfono físico, su teclado virtual ni pruebas de instalación PWA.
- No se implementó traslado entre hospitales o equipos reales: se probó el estado operativo existente del episodio y el destino de sus pendientes.
- No se revisó impresión, ni evidencia clínica, ni preparación para producción. No hay nuevas migraciones ni cambios de paleta.

## Siguiente bloque recomendado

Proteger de forma consistente los formularios aún no guardados al navegar entre secciones/pacientes, y probar recuperación ante pérdida de conexión en esos formularios. Después, comprobar la concordancia de la impresión con visita, tratamiento y perioperatorio, y realizar una revisión breve con teclado y teléfono físico.

No se deriva un porcentaje global del número de pruebas: cobertura automatizada y avance del producto son medidas distintas.

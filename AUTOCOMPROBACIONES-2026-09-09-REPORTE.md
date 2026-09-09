# WardOS — autocomprobaciones y mejora del flujo

Fecha: 2026-09-09. Alcance: aplicación funcional `application/wardos-pilot`, exclusivamente simulación con casos inventados. No se ha modificado la base habitual ni se han generado pacientes en el censo del usuario. La maqueta DesignLab del puerto 8044 no es la aplicación funcional que se probó.

Código y pruebas guardados en el commit local `df1d54f`. La instancia temporal de evaluación se cerró al terminar; para ver estas mejoras debe abrirse la aplicación funcional con su iniciador, no la maqueta.

## Resultado verificado

| Compuerta | Resultado |
| --- | --- |
| Suite interna antes de editar | 130 aprobadas, 0 fallidas |
| Suite interna final | 134 aprobadas, 0 fallidas; 153,323 s en la ejecución completa registrada |
| Incremento | 4 pruebas internas nuevas y una prueba de trazabilidad ampliada |
| Navegador real, Edge | 36 pasos aprobados, 0 fallidos: 18 en escritorio 1440 × 1000 y 18 en móvil simulado 390 × 844 |
| Persistencia | Base temporal SQLite; integridad `ok`; recarga y nuevo acceso conservan datos guardados |
| Datos reales | Ninguno utilizado; no se autoriza uso asistencial |

Los pasos del navegador son comprobaciones encadenadas, no 36 ensayos clínicos ni 36 pruebas independientes. El detalle y los resultados ejecutables están en [guía de autocomprobación](application/wardos-pilot/docs/AUTOMATED_CHECKS.md) y `application/wardos-pilot/test-results/browser/results.json`.

## Tramos cerrados y correcciones

1. **Recorrido reproducible por la interfaz:** paciente vacío → ingreso → prioridad → evolución/SOAP → laboratorio → imagen → dispositivo/antimicrobiano → tratamiento → plan/pendientes → visita. Añade un registro perioperatorio mínimo, cierre de pendiente, recarga, nuevo acceso y un segundo paciente sin herencia cruzada. No amplía el modelo clínico.
2. **Duplicación de tratamiento:** después del aviso se envían los campos actuales, no una copia anterior de la dosis. Si cambia el nombre/tipo, no se reutiliza ciegamente la aceptación anterior. Se bloquean envíos simultáneos del mismo formulario. El recorrido verifica edición posterior al aviso y doble clic.
3. **Borradores al priorizar:** tratamiento y conciliación no enviados se conservan en memoria durante la actualización del mismo paciente, con aviso de que aún deben guardarse. No se almacenan datos clínicos en caché ni almacenamiento local del navegador. El recorrido comprueba que no pasan al segundo paciente.
4. **Guardado y actualización:** durante las mutaciones clínicas cubiertas se impide temporalmente editar la ficha hasta completar su actualización, evitando escritura dentro de un formulario que va a sustituirse. Se libera también ante error. El reintento de un fallo de red provocado conserva los campos.
5. **Laboratorio:** búsqueda por nombre sin sensibilidad a acentos, manteniendo selección explícita y sin asignar por defecto el primer resultado. La unidad sigue al lado del valor según el diseño existente. El recorrido usa bilirrubina directa y crea su entrada por la interfaz si no existe en el catálogo inicial.
6. **Fechas del tratamiento:** volver a ACTIVO elimina la fecha de término del estado actual, preservando el cierre anterior en revisiones. Se rechaza un término explícito en estado activo; al corregir ambas fechas se compara contra el inicio nuevo, antes de escribir en la base. Pruebas nuevas en `tests/test_treatment_refinement.py`.
7. **Trazabilidad del SOAP:** el motivo/fecha de suspensión mostrados tienen también referencia y fotografía de la fuente de suspensión, verificadas en `tests/test_composition.py`.
8. **Lecturas simultáneas:** el servidor local usa cola de 32 conexiones, porque una actualización de paciente consulta ocho módulos. Se observó una negativa de conexión intermitente en una ejecución inicial; la ampliación mitiga esa ráfaga. Una prueba con 32 lecturas/16 trabajadores pasa. No demuestra que la cola fuera la única causa posible ni valida carga de producción.

Se actualizó la versión de caché estática para distribuir el JavaScript nuevo. No hay migraciones adicionales ni cambio de paleta, firma obligatoria, supervisión, prescripción automática o integración hospitalaria.

## Decisiones y límites

- Se creó un ejecutor independiente, no un modo que borre o reinicie el censo del usuario.
- Se utilizó el Edge instalado y una dependencia de desarrollo fijada (Playwright 1.62.1), sin requerir cuentas o herramientas de diseño.
- Los datos y nombres de tratamientos son sintéticos; ninguna dosis es una recomendación.
- La reactivación conserva la semántica técnica ya existente de corrección del tratamiento. No se añadió una regla clínica de suspender/completar ni se infirió una reanudación.
- La protección nueva de borradores no cubre cierre de sesión, recarga o navegación a otro paciente. Tampoco se declara resuelta la preservación de todos los formularios de la aplicación.
- Los tiempos del navegador no miden carga mental ni facilidad percibida. Las apreciaciones de usabilidad del piloto requieren evaluación humana breve cuando sea oportuno.

## Pendientes y siguiente paso

El flujo principal tiene ahora una compuerta de navegador repetible, pero **no corresponde afirmar que todas las funciones están verificadas o que no existen errores**.

Prioridad siguiente: ampliar la misma batería a laboratorio por panel/texto pegado y correcciones, problemas/objetivos, interconsultas y cierre/traslado de episodio con pendientes. Después, proteger borradores de los formularios restantes y comprobar accesibilidad con teclado y un teléfono real.

La impresión necesita revisar concordancia con visita, tratamiento y perioperatorio actuales; no se modificó en esta entrega. Tampoco se auditó evidencia clínica ni se habilitó producción. Ningún bloqueo externo impidió cerrar este tramo.

No se calcula un porcentaje global nuevo a partir del número de tests: los porcentajes anteriores son estimaciones de alcance, no una métrica de calidad. Esta entrega aporta una mejora verificable de estabilidad y cobertura, no un certificado de aplicación terminada.

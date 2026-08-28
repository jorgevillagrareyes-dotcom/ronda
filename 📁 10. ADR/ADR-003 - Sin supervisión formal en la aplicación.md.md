# ADR-003 — Sin supervisión formal en la aplicación

**Estado:** Aceptado · **Fecha:** 09-08-2026

## Contexto

WardOS será utilizado por médicos, internos y especialistas para organizar información, registrar la evolución y seguir pendientes. Ninguna anotación, tarea o sugerencia de WardOS ejecuta por sí misma una acción asistencial sobre el paciente. Introducir una bandeja de aprobación o supervisión formal agregaría complejidad y podría confundirse con una autorización clínica o con la ficha hospitalaria oficial.

## Decisión

El MVP no tendrá módulo de supervisión, firma, aprobación ni estados equivalentes.

- Médicos e internos pueden registrar y actualizar información según sus permisos.
- Cada cambio conserva autor, fecha, hora y procedencia.
- Las sugerencias de WardOS son informativas y separadas del plan humano.
- Incorporar una sugerencia al manejo es una decisión clínica externa a WardOS.
- Las tareas no usan el estado “listo para revisión” ni requieren un supervisor para cerrarse.
- La aplicación puede advertir inconsistencias o datos faltantes, pero no bloquea el trabajo esperando aprobación.

Esta decisión reemplaza las partes de [[ADR-001]] y [[ADR-002 - Gestión primero]] que trataban la supervisión formal como componente del MVP.

## Consecuencias

- Se elimina [[Supervision Review]] y [[Bandeja de supervisión]] del modelo y navegación activos.
- Se mantiene trazabilidad para colaboración, corrección de errores y reconstrucción histórica.
- La responsabilidad clínica continúa perteneciendo al profesional y al marco institucional, no a una transición de estado de WardOS.
- La gobernanza y revisión de la biblioteca de evidencia sigue siendo un proceso separado de la gestión cotidiana de pacientes.


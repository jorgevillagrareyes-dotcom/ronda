# Traspaso clínico y continuidad

**Versión:** 1.0 · **Estado:** Flujo propuesto

## Implementación confirmada I5 — 2026-08-10

- Cada usuario conserva una marca propia de última revisión por episodio.
- Los cambios posteriores se agrupan por laboratorio, tarea, encuentro, evolución, imagen y episodio.
- La interfaz advierte si lo visible puede estar desactualizado; las escrituras con versión antigua se rechazan.
- El responsable principal se traspasa con receptor, autor, momento, resumen y fotografía de pendientes abiertos.
- El traspaso no crea un episodio nuevo, no reinicia pendientes y no modifica problemas, encuentros ni laboratorios.
- El piloto individual funciona con un solo miembro; el formulario solo habilita un traspaso cuando existe otro miembro activo.

## Propuesta pendiente de validación

- Validar con usuarios reales del piloto ficticio si la marca de revisión debe ser siempre explícita o también ofrecerse al cerrar la ficha del paciente.

## Objetivo

Transferir responsabilidad de seguimiento sin perder tareas, contexto ni incertidumbre.

## Contenido mínimo por paciente

- identificación y motivo de hospitalización;
- problemas activos y cambio reciente;
- riesgos inmediatos;
- tareas críticas y vencidas;
- tareas en espera y de qué dependen;
- decisiones condicionadas: “si ocurre X, hacer/evaluar Y”;
- responsable saliente y receptor;
- hora y confirmación de recepción.

## Estados del traspaso

- preparado;
- enviado/presentado;
- recibido;
- observado con discrepancia;
- aceptado;
- incompleto.

## Reglas

- El traspaso no duplica tareas: transfiere su responsabilidad.
- La recepción no implica aprobar decisiones clínicas previas.
- Toda discrepancia importante queda visible y asignada.
- Una tarea crítica sin receptor impide declarar el traspaso completo.
- El resumen narrativo nunca reemplaza la lista estructurada de trabajo abierto.

# Checkpoints automatizados post Ronda 1

## 18-08-2026 · Modo visita — trayectoria clínica

- **Unidad:** ítem 2 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** solo encuentros confirmados/corregidos; orden cronológico; ingreso sin duplicación; ningún juicio automático de evolución.
- **Contenido:** fecha, tipo, subjetivo y examen físico registrado.
- **Prueba visual:** 1280×800 y 390×844, sin desborde ni errores de consola.
- **Prueba automatizada:** confirma orden, exclusión de borradores y conservación exacta del contenido registrado.
- **Caché:** versión estática `wardos-pilot-v0.9.0-visit-2`.
- **Pendiente humano:** utilidad y legibilidad durante una visita real simulada.

## 18-08-2026 · Modo visita — unidades clínicas

- **Unidad:** ítem 4 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** mostrar solamente la unidad registrada junto al valor; cuando falta, declarar `Unidad sin registrar`; no deducir unidades desde el catálogo ni desde resultados previos.
- **Evidencia:** signos vitales con lpm, mmHg, °C y %; cinco laboratorios sintéticos; 1280×800 y 390×844 sin desborde horizontal.
- **Estado acumulado del frente B:** 3/12 unidades cerradas (ítems 2, 3 y 4).

## 18-08-2026 · Modo visita — orden clínico del laboratorio

- **Unidad:** ítem 5 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** Hemograma → Electrolitos → Parámetros inflamatorios → Perfil hepático → Perfil renal → Otros; omitir grupos vacíos y ordenar los exámenes dentro de cada grupo.
- **Evidencia:** seis analitos sintéticos distribuidos en los seis grupos; 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 4/12 unidades cerradas; 8 pendientes.

## 18-08-2026 · Modo visita — curvas desplegables

- **Unidad:** ítem 6 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** las curvas permanecen cerradas por defecto, anuncian el número de exámenes y solo muestran deltas aritméticos sin interpretación clínica automática.
- **Evidencia:** seis curvas, apertura/cierre verificados en 1280×800 y 390×844, sin desborde.
- **Estado acumulado del frente B:** 5/12 unidades cerradas; 7 pendientes.

## 18-08-2026 · Modo visita — simplificación semántica y visual

- **Unidad:** ítem 11 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** eliminar la presentación breve redundante; ordenar el contexto de ingreso con una sola jerarquía; usar `Plan`; mantener sugerencias WardOS inequívocamente separadas.
- **Evidencia:** objetivo propuesto y plan ficticios renderizados sin rótulos técnicos; cuatro subtítulos uniformes; 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 6/12 unidades cerradas; 6 pendientes.

## 18-08-2026 · Modo visita — pendientes prominentes

- **Unidad:** ítem 7 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** ordenar pendientes por prioridad y plazo; mostrar responsable, estado y fecha; destacar alta/crítica sin inventar prioridad ni vencimiento.
- **Evidencia:** pendiente ficticio de prioridad alta con borde rojo hospitalario efectivo `#b4232c`; 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 7/12 unidades cerradas; 5 pendientes.

## 18-08-2026 · Modo visita — SOAP guardado

- **Unidad:** ítem 10 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** mostrar la última versión guardada de S/O/A/P en solo lectura, cerrada por defecto; no exponer buffer transitorio ni añadir acciones de edición, copia o registro.
- **Evidencia:** SOAP completo ficticio, cuatro secciones, cero controles mutables, 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 8/12 unidades cerradas; 4 pendientes.

## 18-08-2026 · Modo visita — ausencias esenciales compactas

- **Unidad:** ítem 9 del rediseño de Modo visita.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** omitir bloques opcionales vacíos, pero reunir ausencias esenciales en una alerta contextual; nunca traducir ausencia como normalidad.
- **Evidencia:** caso completo salvo alergias mostró una única alerta `Alergias`; 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 9/12 unidades cerradas; 3 pendientes.

## 18-08-2026 · SOAP — copia protegida

- **Unidad:** ítem 12 del rediseño.
- **Estado:** interacción completada, probada y validada visualmente.
- **Contrato:** la copia permanece cerrada por defecto, exige una acción previa para revelar el botón, conserva el bloqueo ante cambios no guardados y declara que no registra en la ficha hospitalaria.
- **Evidencia:** apertura/cierre comprobados; botón dentro del formulario; 1280×800 y 390×844 sin desborde; no se activó el portapapeles.
- **Pregunta abierta:** semántica futura de `COPIED` frente a evento auditado sin cambio de estado.
- **Estado acumulado del frente B:** 10/12 unidades cerradas; 2 pendientes.

## 18-08-2026 · Modo visita — tratamiento habitual

- **Unidad:** ítem 8 del rediseño.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** mostrar medicación habitual y terapia antitrombótica solo si fueron registradas; mantenerlas separadas del tratamiento hospitalario actual y evitar duplicación.
- **Evidencia:** medicamento ficticio completo visible una vez; 1280×800 y 390×844 sin desborde.
- **Estado acumulado del frente B:** 11/12 unidades cerradas; 1 pendiente.

## 18-08-2026 · Modo visita — tratamiento antimicrobiano actual

- **Unidad:** subunidad antimicrobiana del ítem 1.
- **Estado:** completada, probada y validada visualmente.
- **Contrato:** mostrar solo cursos activos registrados; incluir fármaco, día, vía e indicación; no transformar planes en tratamientos administrados.
- **Evidencia:** ceftriaxona ficticia día 9, vía intravenosa e indicación ficticia; 1280×800 y 390×844 sin desborde.
- **Límite preservado:** tratamiento hospitalario no antimicrobiano carece de fuente estructurada.
- **Estado acumulado del frente B:** 11/12 unidades cerradas + subunidad antimicrobiana del ítem 1; el ítem 1 no se cierra por inferencia.

### Estado acumulado

- Frente A: permanecen 10 encuentros, 3 priorizaciones y 4 jornadas automatizables.
- Frente B: 11/12 ítems cerrados; día y tratamiento antimicrobiano actual completados. Único pendiente: modelar tratamiento hospitalario no antimicrobiano.

## 18-08-2026 · Cierre de regresión de la sesión prolongada

- Compilación de Python: aprobada para `src`, `scripts` y `tests`.
- Validación sintáctica de `public/app.js`: aprobada.
- Regresión integral: **109/109 pruebas aprobadas** en 102,265 segundos.
- La comprobación estática del orden de Modo visita fue endurecida para verificar semánticamente `estado actual → tratamiento → laboratorio`, sin depender de una cadena frágil de caracteres.
- Validación visual final: escritorio 1280×800 y celular 390×844, sin desborde horizontal.
- La base del piloto asociada a 127.0.0.1:8042 no fue modificada. Al cierre, 8042 no estaba escuchando; esta sesión no lo detuvo ni lo reinició.
- Informe técnico consolidado: `docs/AUTOMATED_ROUND1_CHECKPOINT_2026-08-18.md` en la aplicación canónica.

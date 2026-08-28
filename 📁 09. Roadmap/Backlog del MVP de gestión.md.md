# Backlog del MVP de gestión

**Versión:** 1.3 · **Estado:** Piloto 0.9.0 implementado; correcciones de Ronda 1 verificadas

Este backlog conserva la agrupación por épicas. [[Especificación funcional construible del MVP]] define la línea base funcional y [[Plan de implementación técnica del MVP]] transforma estas épicas en incrementos verticales verificables.

## Épica 1 — Acceso y censo manual

- autenticación y cierre de sesión;
- roles iniciales;
- crear/editar episodio ficticio;
- ingreso manual de paciente nuevo y contexto de hospitalización;
- lista por equipo y ubicación;
- prioridad personal de ronda;
- traslado/alta sin perder historial;
- auditoría de acceso.

## Épica 2 — Pendientes

- ciclo completo de [[Clinical Task]];
- responsables y vencimientos;
- dependencias y espera;
- filtros y búsqueda;
- cierre guiado, cancelación y reapertura;
- críticos, vencidos y huérfanos.

## Épica 3 — Visita

- cinco bloques;
- problemas y [[Daily Objective]];
- plan humano;
- cambios desde última revisión;
- creación rápida de tareas;
- evolución diaria;
- signos vitales y [[Physical Examination]];
- ingreso manual y curvas de [[Laboratory Panel]];
- tres métodos de laboratorio: individual, panel y texto pegado;
- catálogo extensible de exámenes cuantitativos y cualitativos;
- [[Borrador de evolución asistida]] en formato SOAP;
- edición y copia del texto completo;
- resumen registrado con autor y hora.

## Épica 4 — Colaboración

- [[Activity Event]];
- traspaso;
- conflictos de edición;
- acuse de cambios críticos;
- interconsultas en papel.

## Épica 5 — Contingencia y calidad

- exportación imprimible;
- recuperación de borradores;
- copias/restauración;
- accesibilidad y teclado;
- pruebas de los diez escenarios de [[Criterios de aceptación - Núcleo de gestión]].

## Épica 6 — Evidencia complementaria

- biblioteca versionada;
- sugerencias deshabilitables;
- copiar o convertir en tarea solo mediante acción explícita;
- mostrar fuentes y datos ausentes;
- no bloquear el gestor.

## Orden de entrega

1. Censo + tareas personales.
2. Tareas de equipo + actividad.
3. Modo visita + objetivos.
4. Evolución diaria + examen físico + laboratorio y curvas.
5. Traspaso + interconsultas.
6. Contingencia y piloto simulado.
7. Sugerencias clínicas en modo silencioso.

## Estado de ejecución al 27-08-2026 — corte 0.9.0 adaptativo

- I0–I1: implementados y automatizados; validación clínica longitudinal del fundador pendiente.
- I2: implementado y simplificado a responsable único, `Sin asignación`, cierre único con nota opcional y deshacer inmediato.
- I3: implementado con encuentros vacíos/versionados, examen actual sin herencia, dispositivos, tres vías de laboratorio, borradores persistentes, curvas por unidad exacta y ausencia de interpretación clínica automática.
- I4–I7: implementados. En 0.8.2 el SOAP quedó dentro de Evolucionar y Modo visita pasó a ser lectura viva; I5 continuidad, I6 contingencia/métricas e I7 evidencia silenciosa permanecen operativos.
- Piloto de ocho casos: 23 encuentros confirmados, 28 laboratorios, 23 SOAP, ocho tareas abiertas y tres vencidas; sin herencia entre pacientes.
- Validación UX: patrón lista-detalle en escritorio y ficha de pantalla completa a 390 px, sin desplazamiento horizontal. Navegación por teclado sigue cubierta por pruebas de foco; requiere observación humana adicional.
- Correcciones Ronda 1: ingreso completo estable/versionado, estudios con borrador recuperable y corrección, y prioridad personal Alta/Media/Baja visible en censo y paciente.
- Tratamiento hospitalario actual: registro explícito y versionado añadido; se muestra junto a los antimicrobianos en Visita sin deducir indicaciones desde el plan.
- Puerta automatizada actual: 113 pruebas aprobadas; revisión real en escritorio y viewport móvil de 390 px sin desbordamiento.
- Próximo bloque: ampliar las pruebas automáticas de recorrido completo y retomar después el piloto humano individual con casos ficticios propios.

### Pendientes priorizados

1. Automatizar el recorrido nuevo paciente → ingreso → prioridad → evolución → laboratorio → tratamiento → pendientes → visita, incluyendo teléfono y computador.
2. Ejecutar los encuentros humanos restantes de Ronda 1 con el instrumento ya creado y registrar resultados observados, no inferidos.
3. Evaluar si el ingreso necesita un bloque perioperatorio opcional y cuáles campos deben permanecer visibles en visita.
4. Decidir, con datos del piloto, si imágenes y procedimientos se separan y si requieren catálogos configurables.
5. Mantener la biblioteca apagada hasta revisión de comité; no mezclar esta línea con el gestor clínico.
6. Conservar datos exclusivamente ficticios hasta completar seguridad, alojamiento y autorización institucional.

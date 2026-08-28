# Criterios de aceptación — Núcleo de gestión

**Versión:** 1.2 · **Estado:** Criterios I0–I7 automatizados; validación humana longitudinal pendiente

## Gestión de tareas

- Crear tarea con un responsable opcional, prioridad y fecha límite opcional; mostrar exactamente `Sin asignación` si corresponde.
- Cerrar con una única acción, autor/hora y nota libre opcional; ofrecer deshacer inmediato.
- Conservar historial al editar, cancelar o reabrir.
- Mostrar vencidas aunque cambie el turno.
- Detectar tareas sin responsable.
- Transferir responsabilidad sin duplicar la tarea.
- Diferenciar ejecutada, resultado disponible, resultado revisado y decisión tomada.

## Visita e interconsulta

- Identificar cambios, problemas, objetivos y trabajo abierto.
- Ingresar un paciente nuevo manualmente sin usar información real durante diseño o demostración.
- Asignar y modificar la prioridad personal de la ronda desde el censo.
- Registrar síntomas, signos vitales, examen físico, laboratorio, evaluación y plan en la evolución diaria.
- Mostrar curvas por fecha conservando valores, unidades y procedencia.
- Distinguir resultado ingresado de resultado interpretado por el usuario.
- Ingresar un examen individual no preconfigurado.
- Ingresar un panel completo.
- Pegar un bloque de laboratorio, revisar la extracción y confirmarla antes de guardar.
- Generar un borrador SOAP solo con datos ingresados o confirmados.
- Editar el texto completo y copiarlo como base para el sistema hospitalario.
- Impedir que un dato faltante aparezca redactado como hallazgo observado.
- Crear tareas desde el plan sin duplicar texto.
- Mantener sugerencias ocultables y separadas.
- Registrar todos los pasos de la interconsulta en papel.
- No mostrar entregada como respondida.
- Transcribir respuesta con procedencia.

## Autoría y traspaso

- Mostrar autor, fecha, hora y procedencia de cada cambio.
- No incluir bandejas, firmas ni estados de supervisión/aprobación.
- Advertir cuando cambiaron datos materiales desde el último encuentro.
- Preparar trabajo abierto sin crear copias.
- Exigir receptor para tareas críticas.
- Registrar recepción y discrepancias.

## Resiliencia

- Recuperar borradores tras interrupción.
- Detectar conflicto de edición sin sobrescribir silenciosamente.
- Mostrar última sincronización.
- Exportar resumen de contingencia imprimible.
- Conservar auditoría aun cuando una entidad se corrija.

## Casos de prueba obligatorios

1. Resultado solicitado pero nunca revisado.
2. Interconsulta entregada y sin respuesta al cambio de turno.
3. Tarea crítica asignada a usuario ausente.
4. Plan modificado después de registrar la evolución.
5. Paciente trasladado con pendientes abiertos.
6. Alta con anatomía patológica pendiente.
7. Tarea completada por error y reabierta.
8. Dos usuarios editando la misma tarea.
9. Sugerencia rechazada que no reaparece sin información nueva.
10. Sistema sin biblioteca clínica, manteniendo gestión completa.
11. Paciente nuevo creado después de trabajar en otro episodio: todos sus módulos aparecen vacíos y no heredan datos.
12. Examen físico no evaluado: el borrador no lo redacta como normal ni copia el examen previo.
13. Texto de laboratorio pegado con extracción parcial: ningún resultado se guarda hasta su confirmación explícita.
14. Dos resultados con unidades o analitos no comparables: no se unen en una misma curva.
15. Cierre o alta con trabajo abierto: cada pendiente se transfiere, cancela o conserva mediante una decisión explícita y auditada.
16. El espacio del paciente muestra solo dos acciones principales: Evolucionar y Modo visita.
17. Confirmar o corregir un encuentro produce automáticamente un único SOAP con análisis general; copiar o registrar exige revisión humana de S/O/A/P.
18. Modo visita refleja el último encuentro confirmado, laboratorios/imágenes revisados, objetivos, pendientes y plan humano sin botón de generación.
19. A 390 px las acciones se apilan, el diálogo no desborda y los grupos densos pueden plegarse.
20. Con el servidor detenido se muestra una instrucción de recuperación y, tras reiniciarlo, el censo vuelve sin pérdida de datos.

## Trazabilidad

Estos criterios verifican las capacidades enumeradas en [[Especificación funcional construible del MVP]] y deben ejecutarse por incremento según [[Plan de implementación técnica del MVP]].

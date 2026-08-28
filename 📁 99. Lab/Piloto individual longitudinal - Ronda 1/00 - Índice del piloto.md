# Piloto individual longitudinal — Ronda 1

**Versión:** 1.0  
**Fecha de diseño:** 11-08-2026  
**Estado:** Protocolo diseñado; ejecución pendiente  
**Aplicación de referencia:** WardOS 0.8.2 · `synthetic-only`

> [!danger] Límite de uso
> Este paquete utiliza exclusivamente casos ficticios. No está autorizado para pacientes reales ni evalúa la validez clínica de las sugerencias de WardOS.

## Propósito

Medir con un único usuario el tiempo humano, los errores, las omisiones, la carga cognitiva y la utilidad percibida de WardOS durante un recorrido longitudinal de sala. La ronda incluye tres pacientes ficticios parcialmente superpuestos y once encuentros clínicos simulados.

## Decisiones confirmadas respetadas

- WardOS conserva la gestión como núcleo.
- La ficha del paciente mantiene dos acciones: **Evolucionar** y **Modo visita**.
- Cada encuentro nuevo comienza vacío.
- El SOAP es automático, editable y requiere revisión humana.
- El plan humano y las sugerencias WardOS permanecen separados.
- Las interconsultas en papel se representan como pendientes.
- No existe aprobación ni supervisión jerárquica dentro de la aplicación.
- Las fichas clínicas usadas son borradores basados en evidencia y no están validadas por comité.

## Propuestas metodológicas de esta ronda

- Ejecutar tres casos en cinco jornadas clínicas simuladas con superposición parcial.
- Mantener las tarjetas diarias separadas de la pauta de control.
- Cronometrar con un instrumento externo y no modificar la aplicación.
- Evaluar tiempos de escritorio y celular por separado si se usan ambos.
- Tratar los umbrales como señales exploratorias, no como estándares validados.

## Contenido del paquete

1. [[01 - Protocolo de ejecución]]
2. [[02 - Casos y calendario longitudinal]]
3. [[03 - Pauta de control de escenarios]]
4. [[04 - Matriz de cobertura funcional]]
5. [[05 - Instrumento de observación]]
6. [[06 - Pauta de evaluación del SOAP]]
7. [[07 - Métricas y criterios preliminares]]
8. [[08 - Entrevista final de usabilidad]]
9. [[09 - Registro de hallazgos y backlog]]
10. [[10 - Checklist previo y criterios de interrupción]]
11. [[11 - Registro guiado de ejecución]]
12. Tarjetas secuenciales enlazadas desde [[02 - Casos y calendario longitudinal]].

## Secuencia de uso

1. Leer [[01 - Protocolo de ejecución]] y completar [[10 - Checklist previo y criterios de interrupción]].
2. Congelar una **Fecha Cero (F0)** ficticia para traducir los días relativos a fechas que acepte la aplicación.
3. Abrir solo la tarjeta correspondiente al evento actual.
4. Cronometrar según las definiciones operacionales.
5. Completar [[05 - Instrumento de observación]] después de cada evento.
6. Consultar [[03 - Pauta de control de escenarios]] solo después de terminar el evento cronometrado.
7. Al cerrar la ronda, completar [[08 - Entrevista final de usabilidad]] y [[09 - Registro de hallazgos y backlog]].

## Preguntas abiertas para Jorge

- Fecha real de ejecución.
- Dispositivo principal de la ronda medida.
- Si la exploración móvil ocurrirá en la misma ronda o en una posterior.
- Si se conservarán los casos tal como están o se ajustarán antes de congelarlos.

## Condición de cierre futuro

Este índice no cambia a “piloto ejecutado” hasta completar los once encuentros o documentar un criterio de interrupción, consolidar las mediciones y realizar la entrevista final.

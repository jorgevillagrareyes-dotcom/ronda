# WardOS Constitution

**Versión:** 0.1  
**Estado:** Vigente para diseño  
**Última actualización:** 09-08-2026

## Propósito

Esta constitución define los límites que deben respetar las decisiones de producto, diseño clínico y arquitectura de WardOS. La clasificación vigente de decisiones, propuestas y preguntas se mantiene en [[Fase 1 - Fundamentos del producto]].

## Principios no negociables

1. **El juicio clínico pertenece al profesional.** WardOS organiza, recuerda y presenta información; no diagnostica, prescribe ni sustituye la evaluación clínica.
2. **Seguridad antes que automatización.** El sistema no debe presentar contenido generado, heredado o inferido como si hubiese sido observado y validado por un profesional.
3. **Trazabilidad.** Los cambios clínicos y operativos deben conservar autor, fecha, hora y estado de validación cuando corresponda.
4. **Responsabilidad visible.** Todo pendiente que requiera ejecución debe poder mostrar estado, responsable y plazo o condición de resolución cuando sean pertinentes.
5. **Gestión sin autorización clínica interna.** WardOS conserva autoría, cambios, responsables y pendientes, pero no exige un circuito de supervisión o aprobación dentro de la aplicación. Registrar información o mostrar una sugerencia no ejecuta una conducta sobre el paciente.
6. **Continuidad del equipo.** Los integrantes autorizados deben poder conocer qué cambió, qué falta y quién está a cargo.
7. **Carga cognitiva mínima.** La información actual y accionable debe distinguirse del contexto histórico y recuperarse sin reconstrucciones innecesarias.
8. **Aplicabilidad transversal.** El núcleo no debe depender exclusivamente del flujo de Medicina Interna; debe admitir Cirugía y otros servicios con pacientes hospitalizados.
9. **Independencia en el MVP.** La primera versión no depende de integración con el sistema hospitalario.
10. **Datos de diseño seguros.** Durante el diseño, demostraciones y pruebas se utilizan exclusivamente datos ficticios y no identificables.
11. **Evidencia antes que costumbre.** Las propuestas clínicas de WardOS se basan en evidencia científica sólida y guías internacionales vigentes. Las adaptaciones locales deben ser explícitas, trazables y no ocultar la recomendación de referencia.

## Reglas de gobernanza

- Una propuesta no se convierte en decisión confirmada por estar documentada en una especificación.
- Toda decisión clínica ambigua requiere explicitar la pregunta y su método de validación antes de cerrarse.
- Los cambios que afecten seguridad, responsabilidad profesional, privacidad o alcance del MVP deben registrarse mediante ADR.
- Las notas de fases posteriores pueden avanzar como borradores, pero no prevalecen sobre esta constitución ni sobre las decisiones confirmadas de Fase 1.

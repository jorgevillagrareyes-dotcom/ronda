# Prompt inicial para Claude — Auditoría y siguiente sesión

Copia el texto siguiente en Claude después de abrirlo con `INICIAR_CLAUDE_WARDOS.cmd` o dentro del Project WardOS.

---

Audita el estado real completo de WardOS y genera el siguiente prompt maestro para Codex.

Trabaja en modo de planificación: no modifiques archivos. Lee primero las instrucciones de `CLAUDE.md`; después inspecciona la bóveda, la aplicación vigente 0.9.0 y el Design Lab. Confirma con evidencia qué capacidades están implementadas, qué pruebas existen y qué hallazgos humanos de la Ronda 1 siguen pendientes.

Compara especialmente la interfaz productiva 0.9.0 con el diseño adaptativo validado en `📁 99. Lab/WardOS Design Lab`. Determina cuál es el siguiente incremento vertical que aporta más valor al internado y reduce carga cognitiva, pendientes olvidados o tiempo de preparación de visita. No elijas cambios cosméticos aislados y no alteres las decisiones confirmadas.

Entrega:

1. Un resumen breve del estado observado y la evidencia utilizada.
2. Decisiones confirmadas, propuestas y preguntas abiertas, en apartados separados.
3. La prioridad recomendada y su justificación.
4. Un único prompt maestro autocontenido para Codex, siguiendo `02 - Plantilla de prompt maestro Claude a Codex.md`.
5. Dentro del prompt exige inspección previa, implementación, pruebas automatizadas, revisión visual en 390 × 844 y 1440 × 1024, actualización documental y un informe final basado en evidencia.

No uses las copias 0.1.0. No uses datos reales o identificables. No declares que una capacidad está completa solo porque figura en el backlog o porque existe una prueba estrecha.


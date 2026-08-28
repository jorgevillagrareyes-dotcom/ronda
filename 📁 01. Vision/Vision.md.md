# Vision

---

**Versión:** 0.2

**Estado:** Draft

**Última actualización:** 09-08-2026

**Clinical Lead:** Jorge

**Software Architect:** ChatGPT

---

# 1. Introducción

WardOS nace como respuesta a problemas observados por internos de medicina y médicos generales durante el seguimiento de pacientes hospitalizados.

Durante una hospitalización, gran parte del tiempo del equipo médico se destina a buscar información distribuida entre múltiples fuentes, reconstruir la historia clínica del paciente, revisar laboratorios, copiar evoluciones previas y recordar tareas pendientes.

Este proceso consume tiempo, aumenta la carga cognitiva y favorece errores por omisión.

WardOS busca transformar esa experiencia.

No pretende reemplazar el razonamiento clínico del médico.

Pretende reducir la carga de reconstruir contexto y recordar acciones para que el profesional pueda dedicar más tiempo al análisis clínico y a la atención del paciente.

---

# 2. Problema

Actualmente el seguimiento diario de pacientes hospitalizados presenta múltiples dificultades.

- La información clínica se encuentra fragmentada.
- La evolución diaria requiere revisar numerosos documentos previos.
- Los laboratorios deben buscarse manualmente.
- Los pendientes suelen anotarse en papel.
- Existen tareas repetitivas como copiar evoluciones.
- Es fácil olvidar información importante durante la visita médica.
- No existe una visión rápida del estado actual del paciente.

WardOS pretende disminuir estos problemas mediante una plataforma diseñada específicamente para el trabajo clínico diario.

---

# 3. Nuestra visión

Construir un sistema de asistencia y gestión del paciente hospitalizado que haga visible el contexto actual, los cambios y el trabajo pendiente.

Un sistema capaz de organizar información, disminuir la carga cognitiva, facilitar la continuidad entre equipos y acompañar el trabajo clínico sin reemplazar el juicio profesional.

---

# 4. Límites del producto

**Confirmado:** WardOS no toma decisiones clínicas, no realiza diagnósticos, no prescribe tratamientos y no reemplaza el juicio del profesional.

**Confirmado para el MVP:** WardOS funciona de manera independiente del sistema hospitalario.

**Propuesta por validar:** WardOS no será la ficha clínica oficial ni reemplazará los sistemas hospitalarios. La relación operativa y legal con el registro clínico sigue abierta.

“Copiloto clínico” puede utilizarse como metáfora de asistencia, pero no sustituye la definición más amplia acordada en [[ADR-001]].

---

# 5. Principios

- El paciente siempre está primero.
- El juicio clínico pertenece al profesional.
- Los datos se registran una sola vez.
- Toda información debe reutilizarse.
- El sistema debe reducir la carga cognitiva.
- Debe ser más rápido que utilizar papel.
- Debe adaptarse a diferentes hospitales y especialidades.
- Debe facilitar el aprendizaje continuo.

> [!note] Estado de esta nota
> Esta visión es una narrativa de producto en borrador. Las clasificaciones autoritativas de decisiones confirmadas, propuestas y preguntas abiertas están en [[Fase 1 - Fundamentos del producto]].

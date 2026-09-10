# 🏥 WardOS

> Asistencia y gestión del paciente hospitalizado

## Módulo activo

- [[MVP Adulto - Servicio de Cirugía]]
- [[Marco de evidencia - Cirugía adulta]]
- [[Núcleo perioperatorio - Cirugía adulta]]

## Núcleo de gestión

- [[Clinical Task]]
- [[Daily Objective]]
- [[Borrador de evolución asistida]]
- [[Laboratory Result]]
- [[Resumen longitudinal del paciente]]
- [[Ciclo diario de gestión]]
- [[Traspaso clínico y continuidad]]
- [[Interconsultas en papel]]
- [[Censo y priorización de sala]]
- [[Centro de pendientes]]
- [[Modo visita]]
- [[Presentación breve y completa para la visita]]
- [[Ingreso manual y evolución diaria]]
- [[Prototipo Patient Workspace v0.4]]
- [[WardOS - Sistema de diseño adaptativo v1]]
- [[WardOS - Arquitectura de pantallas adaptativas v1]]
- [[WardOS - Handoff diseño adaptativo v1]]
- [[WardOS Design Lab]]
- [[Cómo conectar Claude a WardOS]]
- [[Plantilla de prompt maestro Claude a Codex]]
- [[Especificación funcional construible del MVP]]
- [[Arquitectura lógica del MVP de gestión]]
- [[Modelo de datos y estados del MVP]]
- [[Plan de implementación técnica del MVP]]
- [[I0 - Cimientos del piloto web individual]]
- [[Backlog del MVP de gestión]]

---

## Estado del Proyecto

**Versión de la aplicación:** 0.9.0 — piloto individual con casos ficticios

**Estado:** 🟢 En implementación; el gestor funciona y se verifica con pruebas reproducibles

**Inicio:** Agosto 2026

**Estado vigente:** [[ESTADO-VIGENTE]] — única fuente de estado. Los informes con fecha en el nombre son antecedentes, no el estado actual.

---

# Documentación

## 📖 Constitución

- [[WardOS Constitution]]

## 🚀 Producto

- [[Fase 1 - Fundamentos del producto]]
- [[Vision]]
- [[Mission]]
- [[Product Philosophy]]

## 🩺 Clinical Workflow

- [[Preparación y visita clínica]]

## 🧠 Domain Model

- [[Patient]]
- [[Clinical Problem]]
- [[Clinical Encounter]]

## 🩻 UI-UX

- [[Patient Workspace]]
- [[Physical Examination]]
- [[Laboratory Panel]]
- [[WardOS - Sistema de diseño adaptativo v1]]
- [[WardOS - Arquitectura de pantallas adaptativas v1]]

## 🖥️ Modules

- [[Cobertura clínica por servicios]]
- [[MVP Adulto - Servicio de Cirugía]]
- [[Apendicitis aguda - Ficha clínica]]

## 🤖 AI Copilot

- [[Propuestas de manejo clínico]]

## 🏗️ Technical Architecture

- [[Arquitectura lógica del MVP de gestión]]
- [[Modelo de datos y estados del MVP]]
- [[Plan de implementación técnica del MVP]]

## 🛣️ Roadmap

- [[Especificación funcional construible del MVP]]
- [[Backlog del MVP de gestión]]
- [[Criterios de aceptación - Núcleo de gestión]]
- [[Métricas del MVP de gestión]]
- [[WardOS - Handoff diseño adaptativo v1]]

## 📜 Architecture Decisions (ADR)

- [[ADR-001]]
- [[ADR-002 - Gestión primero]]
- [[ADR-003 - Sin supervisión formal en la aplicación]]
- [[ADR-004 - Evolución asistida y exportación como texto base]]
- [[ADR-005 - Arquitectura del piloto web I0]]

## 🤝 Colaboración entre IA

- `CLAUDE.md` — contexto operativo que Claude Code carga automáticamente.
- [[Cómo conectar Claude a WardOS]] — acceso local y alternativa Claude Project.
- [[Instrucciones para Claude Project]] — texto para la configuración de Claude.ai.
- [[Plantilla de prompt maestro Claude a Codex]] — contrato de cada sesión.
- [[Prompt inicial para Claude - Auditoría y siguiente sesión]] — primer mensaje listo para usar.

---

# Objetivo

Crear un sistema de asistencia y gestión del paciente hospitalizado que ayude a internos de medicina y médicos generales a preparar la visita, coordinar pendientes y reconstruir el contexto clínico sin reemplazar el juicio profesional.

---

# Filosofía

> El médico debe dedicar su tiempo a pensar en el paciente, no a buscar información dispersa.

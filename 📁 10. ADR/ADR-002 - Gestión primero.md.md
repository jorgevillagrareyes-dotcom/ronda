# ADR-002 — Gestión primero

**Estado:** Aceptado · **Fecha:** 09-08-2026

## Contexto

WardOS tendrá una biblioteca de evidencia y podrá ofrecer sugerencias clínicas. Sin embargo, el objetivo principal es gestionar el trabajo del paciente hospitalizado y prevenir pérdida de pendientes, contexto y responsabilidad.

## Decisión

El núcleo del producto será útil sin activar sugerencias clínicas. Censo, ingreso manual, tareas, objetivos, evolución diaria, visita y traspaso constituyen el MVP funcional. La evidencia y las sugerencias son un complemento importante y desacoplado; no ejecutan conductas ni requieren un circuito de aprobación dentro de WardOS.

## Consecuencias

- El motor clínico no bloquea la implementación del gestor.
- Una caída o retiro de la biblioteca no impide acceder a tareas y plan humano.
- Las sugerencias no crean ni completan tareas sin una acción explícita del usuario.
- Las métricas primarias serán operativas: omisiones, tiempo de preparación, tareas huérfanas, vencimientos y continuidad.
- La seguridad clínica sigue siendo obligatoria porque las tareas contienen información de salud.

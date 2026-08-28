# Clinical Problem

Version: 0.1

Status: Draft de fase posterior

> [!warning] Alcance
> Esta especificación es una propuesta clínica pendiente de validación; no convierte sus definiciones en decisiones confirmadas de Fase 1.

---

# Objetivo

Un Clinical Problem representa cualquier condición clínica que requiere seguimiento, tratamiento o vigilancia durante la hospitalización.

Es la unidad fundamental sobre la cual el médico organiza su razonamiento clínico.

WardOS organiza el seguimiento del paciente a partir de sus problemas activos y no únicamente de diagnósticos.

---

# ¿Qué puede ser un Clinical Problem?

Un problema clínico puede corresponder a:

- Un diagnóstico confirmado.
- Un diagnóstico en estudio.
- Un síndrome.
- Un signo o síntoma relevante.
- Una alteración de laboratorio.
- Una complicación.
- Un riesgo clínico.
- Un problema funcional.

Ejemplos:

- Neumonía adquirida en la comunidad
- Hipoxemia
- Lesión renal aguda
- Hipokalemia
- Riesgo de delirium
- Desnutrición
- Dolor postoperatorio

---

# Atributos

Cada problema clínico posee:

## Identificación

- Nombre
- Fecha de inicio
- Estado (Activo / Resuelto)
- Prioridad (Alta / Media / Baja)

---

## Seguimiento

- Evolución
- Objetivos
- Tratamientos relacionados
- Exámenes relacionados
- Procedimientos relacionados
- Especialidades involucradas

---

## Seguridad

- Complicaciones a vigilar
- Alertas importantes

---

## Estado actual

Debe responder rápidamente:

- ¿Está mejor?
- ¿Está igual?
- ¿Está peor?

La interpretación siempre corresponde al clínico.

WardOS únicamente organiza la información disponible.

---

# Relación con otros módulos

Un problema clínico puede estar asociado a:

- Laboratorios
- Medicamentos
- Antibióticos
- Imágenes
- Interconsultas
- Dispositivos
- Pendientes
- Objetivos diarios
- Evoluciones

---

# Principios

- Todo problema debe poder seguirse en el tiempo.
- Un paciente puede tener múltiples problemas simultáneamente.
- Los problemas pueden aparecer o resolverse durante la hospitalización.
- Toda información clínica debe asociarse, cuando sea posible, a uno o más problemas.
- WardOS nunca interpreta automáticamente la evolución clínica; únicamente presenta información organizada para facilitar el juicio del médico.

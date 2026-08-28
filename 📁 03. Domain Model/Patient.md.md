# Patient

**Versión:** 0.1  
**Estado:** Draft de fase posterior  

> [!warning] Alcance
> Este modelo conserva trabajo preliminar útil, pero sus campos y reglas aún no son decisiones confirmadas de Fase 1. Durante diseño y pruebas solo deben utilizarse datos ficticios y no identificables.

## Objetivo

El paciente es la entidad central de WardOS.

Toda la información del sistema existe para facilitar su seguimiento clínico durante la hospitalización.

---

## Información permanente

Información que prácticamente no cambia durante la hospitalización.

- Nombre
- Edad
- Sexo
- RUT / ID
- Servicio
- Habitación
- Fecha de ingreso
- Días de hospitalización
- Morbilidades
- Alergias
- Historia clínica resumida
- Motivo de ingreso

---

## Información dinámica

Información que cambia durante la hospitalización.

- Problemas activos
- Examen físico diario
- Signos vitales
- Laboratorios
- Medicamentos
- Antibióticos (con contador de días)
- Dispositivos
- Procedimientos
- Interconsultas
- Evoluciones
- Pendientes
- Planes

---

## Información derivada

Información calculada automáticamente por WardOS.

- Días hospitalizado
- Días de antibióticos
- Tendencias de laboratorios
- Cambios desde ayer
- Eventos relevantes
- Resumen diario

---

## Principios

- El paciente es la unidad principal del sistema.
- La información permanente nunca debe volver a escribirse.
- La información diaria solo debe registrar los cambios.
- Toda la información debe estar disponible sin revisar evoluciones antiguas.

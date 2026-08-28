# Censo y priorización de sala

**Versión:** 1.1 · **Estado:** Priorización personal de tres niveles implementada en 0.9.0

## Objetivo

Permitir que el usuario sepa en menos de un minuto qué pacientes requieren preparación o acción primero.

## Una fila por paciente

- identificador, edad, cama y días hospitalizado;
- diagnóstico/problema principal;
- día postoperatorio y antibiótico cuando corresponda;
- cambio desde ayer: mejor/igual/peor, validado por clínico;
- tareas críticas, vencidas, para hoy y en espera;
- resultados nuevos no revisados;
- evaluación diaria aún no registrada;
- posible alta y barreras;
- última actualización y responsable actual.

## Filtros

Mi lista, equipo, ubicación, especialidad, nuevo ingreso, crítico, vencido, sin responsable, esperando tercero, posible alta y no actualizado hoy.

## Priorización

WardOS puede ordenar por reglas transparentes:

1. tarea crítica vencida o deterioro;
2. decisión tiempo-dependiente;
3. pabellón/procedimiento próximo;
4. resultado crítico no revisado;
5. alta bloqueada;
6. tiempo desde última evaluación.

El usuario puede cambiar orden y debe ver por qué un paciente fue priorizado. No se generará un “riesgo” opaco.

Además, al comenzar la jornada cada usuario asigna manualmente una prioridad personal:

- **Alta**;
- **Media**;
- **Baja**;
- **Sin priorizar**, como ausencia de decisión y no como cuarto nivel.

La prioridad se cambia con un toque desde la tarjeta del censo o desde la franja del paciente, sin justificar ni confirmar. El censo puede ordenarse Alta → Media → Baja → Sin priorizar. Cada cambio queda auditado. La prioridad manual no modifica datos clínicos ni reemplaza señales de deterioro, tareas críticas o resultados nuevos.

El color refuerza pero no reemplaza el texto: rojo hospitalario para Alta, azul para Media y gris para Baja.

## Acciones rápidas seguras

Asignar prioridad de ronda, abrir la evolución diaria, reconocer cambio, ingresar laboratorio, añadir tarea y preparar traspaso. No completar tareas críticas ni incorporar sugerencias desde la fila.

## Pregunta abierta

Cuando se habilite colaboración, decidir si se mantiene solo la prioridad personal o se incorpora además una prioridad compartida claramente separada.

## Actualización confirmada 2026-08-12

### Decisiones confirmadas

- La prioridad manual se ofrece en un control compacto y visible, sin cuadros de texto amplios ni confirmación adicional.
- Registrar la selección basta: no existe una segunda acción de “marcar revisado”.
- El control conserva los tres niveles Alta, Media y Baja; no seleccionar ninguno significa Sin priorizar.
- La prioridad manual sigue siendo organizativa y nunca reemplaza alertas clínicas, resultados críticos ni tareas urgentes.

### Propuesta pendiente de validación

- Confirmar durante la ronda simulada que el color hospitalario ayuda a localizar prioridades sin depender exclusivamente de él.

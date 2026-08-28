# Supervision Review

**Estado:** Retirado del alcance activo por [[ADR-003 - Sin supervisión formal en la aplicación]]

> [!important] Decisión vigente
> WardOS no tendrá un modelo de aprobación o supervisión clínica en el MVP. Esta nota se conserva únicamente como antecedente histórico y no debe orientar la implementación.

**Versión:** 1.0 · **Estado:** Especificación propuesta

## Propósito

Permitir que el médico responsable supervise el trabajo del interno sin borrar autoría ni crear la falsa impresión de que toda actividad fue realizada por el supervisor.

## Objetos revisables

- resumen de visita;
- plan por problema;
- tarea crítica o de alto riesgo;
- cierre preparado por interno;
- sugerencia WardOS aceptada;
- alta y pendientes de continuidad;
- corrección de datos clínicos importantes.

## Estados de revisión

- no requerida;
- pendiente;
- revisada sin cambios;
- aprobada;
- devuelta con observaciones;
- modificada por supervisor;
- expirada por cambio clínico.

## Reglas

- Aprobar no cambia el autor original.
- Modificar crea una versión atribuida al supervisor.
- Una devolución debe indicar qué falta y puede crear una tarea.
- Nueva información material puede invalidar una aprobación previa.
- WardOS no debe generar “firmas automáticas”.
- El interno puede preparar; el tratante aprueba las sugerencias clínicas incorporadas.

# Prototipo Patient Workspace v0.4

**Versión:** 0.4  
**Estado:** Prototipo navegable auditado  
**Datos:** exclusivamente ficticios

## Decisiones confirmadas representadas

- Ficha nueva vacía, con carga clínica desde cero y sin datos heredados.
- Vista **Ingreso** como primera pantalla del paciente nuevo.
- Campos faltantes visibles como **Sin registrar**, sin inferencias automáticas.
- Datos de cada módulo aislados por paciente.
- Análisis y plan organizados por problemas.
- [[Presentación breve y completa para la visita]].
- Bloque perioperatorio activable u ocultable por paciente.
- Resumen longitudinal, evolución, laboratorio, imágenes, tratamientos y pendientes conservados.
- Evolución SOAP completa, editable y preparada para copiar.
- Todos los controles visibles producen una acción comprobable.

## Organización quirúrgica

- estado actual y prioridad;
- día de hospitalización, postoperatorio y antibióticos;
- procedimiento e intraoperatorio;
- dolor, tolerancia, función digestiva, diuresis y balance;
- herida, drenajes, ostomías y accesos;
- profilaxis, movilización y soporte;
- problemas y objetivos;
- laboratorio, imágenes y microbiología;
- pendientes, interconsultas y alta.

## Auditoría obligatoria

1. Navegación principal y pestañas del paciente.
2. Alta de paciente ficticio.
3. Prioridad de ronda.
4. Alta de tarea.
5. Historia completa.
6. Activación/desactivación perioperatoria.
7. Generación y copia de SOAP.
8. Análisis/plan por problemas.
9. Laboratorio individual, panel y texto.
10. Alta de imagen, tratamiento y dispositivo.
11. Presentación breve y completa.
12. Adaptación a escritorio, móvil y modo oscuro.

## Resultado de auditoría

- Se comprobó que crear un paciente con datos mínimos abre un ingreso vacío y no muestra anamnesis, hemodinamia, laboratorio, problemas, tratamientos ni evolución del caso Álamo.
- Se comprobó que el resumen del paciente nuevo utiliza solo lo ingresado y enumera los campos faltantes.
- Los formularios de paciente, laboratorio, tareas, problemas, estudios, tratamientos y dispositivos ya no usan ejemplos como valores guardables; solo como `placeholder`.
- Los 60 botones estáticos y los controles generados dinámicamente tienen una respuesta visible.
- Se probaron altas de pacientes, tareas, problemas, imágenes, tratamientos, dispositivos y las tres vías de ingreso de laboratorio.
- Se probó el cambio de prioridad y la selección de pacientes desde el censo.
- Se probó la generación breve/completa de la visita y la inclusión/exclusión del bloque perioperatorio.
- Se probó la generación, registro interno y selección para copia del borrador SOAP.
- No se detectaron errores de ejecución ni desborde horizontal en 1024, 736 y 360 px, en modo claro y oscuro.

## Preguntas abiertas

- ¿Qué campos perioperatorios deben ser obligatorios en preoperatorio y postoperatorio?
- ¿Cómo conservar ediciones manuales al regenerar presentaciones?
- ¿Qué plantilla por problemas será más rápida durante la visita?
- ¿Qué información debe quedar siempre visible mientras se navega?

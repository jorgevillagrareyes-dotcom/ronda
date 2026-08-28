# Prototipo Patient Workspace v0.3

**Versión:** 0.3  
**Estado:** Reemplazado por [[Prototipo Patient Workspace v0.4]]  
**Datos:** exclusivamente ficticios

## Decisiones confirmadas representadas

- [[Resumen longitudinal del paciente]] recuperado como entrada principal.
- Resumen y evolución diaria son vistas distintas y complementarias.
- Navegación por Resumen, Evolución, Laboratorio, Imágenes, Tratamientos y Pendientes.
- Evolución SOAP compuesta desde datos ingresados o confirmados.
- Borrador completo, editable y preparado para copiar como base al sistema hospitalario.
- Autoría médica; WardOS solo compone el texto.
- Laboratorio universal mediante [[Laboratory Result]].
- Ingreso individual, por panel y mediante texto pegado con confirmación.
- Curva disponible para cualquier examen cuantitativo seriado.
- Resultados cualitativos representados en tabla o cronología.

## Propuestas a validar

- SOAP como plantilla inicial transversal.
- Patient Workspace con seis pestañas internas.
- Resumen organizado por los cinco bloques confirmados.
- Generación determinística inicial antes de incorporar composición lingüística más avanzada.
- Selección del examen que se desea representar como curva.

## Casos de prueba

1. Abrir un paciente desde el censo y comprenderlo desde el resumen.
2. Pasar a Evolución sin perder el contexto longitudinal.
3. Cambiar un dato y regenerar el borrador SOAP.
4. Editar y preparar el texto completo para copiar.
5. Añadir un examen no preconfigurado.
6. Ingresar un panel.
7. Pegar un bloque, revisar la extracción y confirmarlo.
8. Representar un examen cuantitativo nuevo como curva.
9. Conservar un cultivo como resultado cualitativo aunque contenga “48 h”.

## Preguntas abiertas

- ¿SOAP será suficiente para Cirugía o se requiere una plantilla quirúrgica adicional?
- ¿El resumen longitudinal debe abrirse siempre o recordar la última pestaña?
- ¿Qué campos mínimos se exigirán antes de generar el borrador?
- ¿Cómo se protegerán las ediciones manuales al regenerar?
- ¿Qué estructura tendrán imágenes, procedimientos, antibióticos y drenajes en las siguientes iteraciones?

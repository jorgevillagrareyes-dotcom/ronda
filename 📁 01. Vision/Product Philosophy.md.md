# Product Philosophy

**Versión:** 0.1  
**Estado:** Draft  
**Última actualización:** 09-08-2026

## Tesis de producto

El trabajo hospitalario no falla solamente por falta de información, sino porque la información, los cambios y las acciones quedan separados. WardOS debe unir contexto clínico y coordinación operativa alrededor del paciente, sin apropiarse del juicio profesional.

## Principios confirmados

- WardOS es un sistema de asistencia y gestión del paciente hospitalizado.
- El MVP sirve primero a internos de medicina y médicos generales.
- Debe funcionar en Medicina Interna, Cirugía y otros servicios de hospitalización.
- Puede comenzar como herramienta individual, pero su modelo debe admitir colaboración.
- Los cambios y pendientes deben ser visibles para los integrantes autorizados.
- El médico responsable debe poder supervisar el trabajo realizado.
- El MVP es independiente del sistema hospitalario.
- Durante el diseño no se utilizan datos reales ni identificables.

## Principios de diseño propuestos

- Diseñar primero para el momento de mayor carga cognitiva: preparación y ejecución de la visita.
- Mostrar antes lo nuevo, lo riesgoso y lo accionable; mantener el contexto histórico disponible bajo demanda.
- Registrar una vez y reutilizar sin convertir el contenido previo en una nueva observación clínica.
- Separar con claridad borrador, dato importado o generado y contenido validado.
- Hacer que cada pendiente tenga un cierre verificable, no solo una marca de completado.
- Mantener el núcleo común pequeño y permitir adaptación por servicio.

## Preguntas abiertas

- ¿Qué funciones mínimas hacen que el uso individual entregue valor antes de habilitar equipos?
- ¿Qué ediciones de alto riesgo requieren confirmación adicional para prevenir errores de registro?
- ¿Cómo se resuelven desacuerdos o ediciones simultáneas entre integrantes?
- ¿Qué información puede introducirse manualmente en un MVP independiente sin duplicar trabajo de forma inaceptable?

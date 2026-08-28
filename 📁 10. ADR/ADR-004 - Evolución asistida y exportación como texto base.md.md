# ADR-004 — Evolución asistida y exportación como texto base

**Estado:** Aceptado · **Fecha:** 09-08-2026

## Contexto

La evolución diaria es repetitiva, sigue estructuras conocidas y consume tiempo. El médico seguirá siendo quien evalúa al paciente y escribe la evolución, pero WardOS puede aliviar la redacción componiendo un borrador a partir de los datos que el propio médico va registrando.

WardOS será una herramienta interna e independiente del sistema hospitalario durante el MVP. Sin embargo, el texto debe ser suficientemente completo para utilizarse como base de la evolución oficial.

## Decisión

- WardOS generará un [[Borrador de evolución asistida]] editable.
- El formato inicial propuesto es SOAP.
- Solo se usarán datos ingresados o confirmados por el médico.
- No se inventarán hallazgos ni se copiará automáticamente el examen previo.
- El médico revisará y editará el borrador antes de registrarlo internamente.
- Se ofrecerá una acción para copiar el texto como base al sistema hospitalario.
- La acción de copiar no afirma que el texto fue incorporado a la ficha oficial.
- Los laboratorios podrán ingresarse individualmente, por panel o mediante texto pegado con confirmación previa.

## Consecuencias

- El modelo debe conservar trazabilidad entre texto y datos fuente.
- Debe diferenciarse borrador generado, edición médica, versión registrada y copia.
- La calidad del texto depende de la completitud de los datos; las ausencias deben ser visibles.
- El generador de evolución pertenece al núcleo de gestión, mientras las recomendaciones terapéuticas siguen desacopladas.


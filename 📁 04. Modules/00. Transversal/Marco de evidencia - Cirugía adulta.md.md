# Marco de evidencia — Cirugía adulta

**Versión:** 1.0  
**Estado:** Arquitectura clínica propuesta para validación  
**Última revisión de evidencia:** 09-08-2026

## Decisiones confirmadas

- WardOS mostrará por separado el plan escrito por el médico o interno y las propuestas generadas por WardOS.
- Las propuestas se basarán primero en evidencia científica y guías internacionales vigentes; la costumbre local no sustituye la evidencia.
- Las guías clínicas del MINSAL serán una fuente obligatoria cuando exista una guía aplicable.
- Si una guía MINSAL está desactualizada, incompleta o en actualización, WardOS la comparará con evidencia internacional reciente y mostrará la discrepancia.
- La decisión clínica permanece en el equipo tratante. WardOS no prescribe, no ejecuta órdenes y no transforma una sugerencia en plan aceptado sin acción humana trazable.
- No se usarán datos reales o identificables de pacientes durante diseño, pruebas o demostraciones.
- Un comité clínico revisará, aprobará y versionará la biblioteca de recomendaciones.
- En la atención individual, todo contenido de WardOS seguirá siendo una sugerencia que debe ser evaluada y aprobada por el médico tratante.
- La aplicación utilizará una biblioteca clínica versionada y actualizada con cada versión del producto, no una búsqueda abierta de evidencia en tiempo real.
- WardOS presentará evidencia nacional e internacional. La adaptación a disponibilidad, resistencia antimicrobiana, formularios y circuitos corresponde a cada centro y al juicio del médico tratante.
- En versiones posteriores a la puesta en marcha existirá un comité externo de revisores. No es una dependencia del MVP, pero la arquitectura debe conservar autoría, conflictos de interés, revisión, aprobación, versión y fecha de expiración para hacerlo posible.

## Jerarquía propuesta de fuentes

1. Guías MINSAL/DIPRECE vigentes, registrando año y estado de vigencia.
2. Guías internacionales recientes, elaboradas con metodología explícita: GRADE o equivalente.
3. Revisiones sistemáticas y metaanálisis recientes.
4. Ensayos clínicos y estudios observacionales de alta calidad cuando una guía no responda la pregunta.
5. Consenso experto, identificado como tal, solo cuando falte evidencia superior.

La guía MINSAL no se ocultará aunque difiera de la recomendación internacional. La interfaz debe mostrar ambas, explicar la diferencia y permitir al clínico justificar su elección.

## Estado inicial de fuentes MINSAL relevantes

| Área | Documento MINSAL identificado | Estado al 09-08-2026 | Uso en WardOS |
|---|---|---|---|
| Colelitiasis/colecistectomía | Guía de colecistectomía preventiva en adultos de 35–49 años; actualización 2014 | Desactualizada y de alcance etario estrecho | Mostrar sus garantías y recomendaciones aplicables; contrastar con WSES 2020 y Tokyo 2018 para enfermedad aguda |
| Cáncer colorrectal | Recomendaciones de guía 2013, revisadas para vigencia en 2018 | Parcialmente vigente; requiere contraste | Comparar con ASCRS 2022 y estándares oncológicos actuales; toda recomendación discordante debe advertirse |
| Cáncer de mama | Guía GRADE actualmente parcial/en elaboración; recomendaciones anteriores disponibles | Incompleta para todo el trayecto quirúrgico | Combinar con guías internacionales actuales y discusión multidisciplinaria; marcar capítulos no cubiertos por MINSAL |
| Gran quemado | Guía clínica MINSAL 2016 | Útil para organización y criterios de gran quemado, pero antigua | Contrastar reanimación, derivación, cirugía y soporte con ABA vigente |
| Cáncer pulmonar | Recomendaciones MINSAL en proceso de actualización | Cobertura cambiante | Verificar versión al generar cada propuesta; complementar con guías torácicas/oncológicas actuales |
| Politrauma | Problema GES con documentos MINSAL asociados | Cobertura nacional relevante, no suficiente para todas las lesiones | Complementar con ACS-TQP, WSES y escalas anatómicas AAST |

> [!warning] Regla de vigencia
> La fecha de publicación no basta. Cada ficha debe registrar fecha de búsqueda, versión consultada, población, pregunta clínica, fuerza de recomendación y si existe una actualización anunciada.

## Contrato de una propuesta clínica de WardOS

Toda propuesta debe incluir:

- pregunta clínica concreta;
- datos del paciente usados y datos críticos ausentes;
- recomendación y fuerza, cuando la fuente la informe;
- fuente, año y enlace;
- concordancia o discrepancia con MINSAL;
- beneficios, riesgos y contraindicaciones relevantes;
- nivel de urgencia y condición que obliga a escalar;
- responsable humano que debe evaluarla;
- estado: `propuesta`, `aceptada`, `modificada`, `rechazada` o `expirada`;
- motivo documentado si se incorpora o descarta.

## Reglas de seguridad

- No proponer manejo definitivo con inestabilidad no abordada, diagnóstico incierto crítico o datos esenciales ausentes.
- En esos casos, priorizar estabilización, reevaluación, estudios o evaluación especializada.
- No convertir un score en diagnóstico ni indicación automática.
- No recomendar antibióticos sin foco, alergias, función renal/hepática, microbiología disponible y epidemiología institucional.
- No recomendar retiro de drenaje por débito aislado: integrar tipo, aspecto, tendencia, fuga, infección, imagen, objetivo y hallazgos operatorios.
- No sugerir alta sin criterios clínicos, funcionales, farmacológicos y de continuidad.
- Toda recomendación queda invalidada cuando cambian de forma material el diagnóstico, la gravedad o los datos de entrada.

## Scores transversales permitidos

| Dominio | Instrumentos | Límite explícito |
|---|---|---|
| Riesgo perioperatorio | ASA-PS, RCRI cuando corresponda, NSQIP si está disponible | No sustituyen evaluación individual ni capacidad local |
| Tromboembolismo | Caprini en pacientes quirúrgicos seleccionados | Debe coexistir con riesgo hemorrágico y procedimiento |
| Complicaciones | Clavien–Dindo y Comprehensive Complication Index | Clasifican resultado; no indican por sí solos el manejo |
| Fragilidad | Clinical Frailty Scale en adultos mayores apropiados | No usar aisladamente para negar tratamiento |
| Sepsis/deterioro | SOFA y criterios clínicos; NEWS2 como alerta operativa si se adopta | qSOFA no descarta sepsis |
| Nutrición | NRS-2002 o herramienta institucional validada | Debe conducir a evaluación, no a nutrición automática |

## Fuentes maestras iniciales

### Chile

- DIPRECE, Guías de Práctica Clínica: https://diprece.minsal.cl/programas-de-salud/guias-clinicas/
- Intervenciones quirúrgicas GES: https://diprece.minsal.cl/le-informamos/auge/acceso-guias-clinicas/guias-clinicas-por-grupo-de-patologias/intervenciones-quirurgicas/
- Colecistectomía preventiva en adultos: https://diprece.minsal.cl/wrdprss_minsal/wp-content/uploads/2016/03/Colesistectomia-preventiva-adultos.pdf
- Gran quemado: https://diprece.minsal.cl/wrdprss_minsal/wp-content/uploads/2016/04/GPC-GRAN-QUEMADO-FINAL-18-MARZO-2016_DIAGRAMADA.pdf
- Cáncer colorrectal: https://diprece.minsal.cl/garantias-explicitas-en-salud-auge-o-ges/guias-de-practica-clinica/cancer-colorrectal-en-personas-de-15-anos-y-mas/recomendaciones/recomendaciones-vigentes-de-la-guia-anterior/
- Cáncer de mama: https://diprece.minsal.cl/garantias-explicitas-en-salud-auge-o-ges/guias-de-practica-clinica/cancer-de-mama/recomendaciones-grade/

### Internacional

- WSES: https://wjes.biomedcentral.com/
- European Hernia Society/HerniaSurge: https://europeanherniasociety.eu/guidelines/
- ASCRS: https://fascrs.org/healthcare-providers/clinical-practice-guidelines
- ESVS: https://esvs.org/guidelines/
- British Thoracic Society: https://www.brit-thoracic.org.uk/clinical-resources/
- American Burn Association: https://www.ameriburn.org/quality-care/clinical-practice-guidelines
- ACS Trauma Quality Programs: https://www.facs.org/quality-programs/trauma/quality/best-practices-guidelines/
- American Society of Breast Surgeons: https://www.breastsurgeons.org/resources/statements/

## Propuestas pendientes de validación

- Revisión programada de evidencia cada seis meses y revisión extraordinaria ante una nueva guía mayor o alerta de seguridad.
- Las recomendaciones con evidencia baja o conflicto entre guías se mostrarán como opciones razonadas, nunca como una única conducta correcta.
- Las guías clínicas chilenas de sociedades, universidades y redes —por ejemplo, documentos de infectología y antimicrobianos de la Pontificia Universidad Católica de Chile— podrán incluirse como evidencia nacional complementaria, con autoría, fecha, alcance y metodología. No se tratarán como protocolo aplicable automáticamente a todos los centros.

## Preguntas abiertas

- ¿Cómo se compondrá el comité, qué quórum necesitará y cómo manejará conflictos de interés?
- ¿Cuál será la periodicidad definitiva de actualización y qué eventos obligarán a publicar una versión extraordinaria?

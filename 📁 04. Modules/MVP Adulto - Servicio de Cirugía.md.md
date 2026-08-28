# MVP Adulto - Servicio de Cirugía

**Versión:** 1.2  
**Estado:** Arquitectura del módulo completa; expansión y validación clínica en curso  
**Última actualización:** 10-08-2026

## Decisiones confirmadas

- La primera versión de WardOS cubrirá pacientes adultos.
- El primer servicio priorizado será Cirugía.
- La cobertura se ampliará progresivamente por patologías.
- Un paciente quirúrgico puede tener múltiples problemas simultáneos, incluidos problemas médicos y complicaciones perioperatorias.
- El primer servicio quirúrgico incluirá Cirugía General, Cirugía Digestiva, Cirugía de Tórax, Cirugía Vascular, Cirugía Plástica, Cirugía Colorrectal, Cirugía de Trauma y Cirugía de Mama.
- Cirugía General y Cirugía Digestiva se modelarán como especialidades separadas, de acuerdo con el uso señalado para Chile.
- Cirugía Digestiva incluirá el área hepatobiliar y pancreática.
- Urología, Traumatología ortopédica, Neurocirugía y otras especialidades quirúrgicas independientes se abordarán posteriormente.
- Cirugía Cardiovascular queda fuera del alcance definido.
- Cirugía Bariátrica y Metabólica queda fuera del alcance definido.
- Cirugía Endocrina se abordará en una fase posterior.
- Pared abdominal y hernias forman parte de Cirugía General.
- Las urgencias quirúrgicas se asignan según su causa y territorio anatómico, no a una especialidad genérica de urgencia.
- La cobertura objetivo comprende todas las patologías quirúrgicas adultas posibles dentro de las especialidades incluidas, tanto electivas como urgentes; su implementación será progresiva.
- Cirugía de Trauma coordinará integralmente al paciente politraumatizado, manteniendo cogestión y responsabilidades explícitas por territorio.
- Solo médicos, internos y especialistas tendrán acceso a la aplicación en esta etapa.
- Las sugerencias clínicas son propuestas separadas del plan humano. WardOS no implementará un flujo interno de supervisión o aprobación: el médico decide si las incorpora, modifica o descarta, y un comité clínico externo revisará la biblioteca que las sustenta cuando exista esa gobernanza.
- El manejo oncológico será integral dentro del episodio hospitalario, incluido ingreso electivo para cirugía y hospitalización por complicaciones. No pretende sustituir el seguimiento ambulatorio.
- La hernia paraestomal pertenece a Cirugía Colorrectal.
- El absceso hepático pertenece a Cirugía Digestiva.
- La hemorragia digestiva alta pertenece primariamente a Medicina Interna. La hemorragia digestiva baja con manejo quirúrgico pertenece a Cirugía, habitualmente Colorrectal según su origen.

## Navegación del módulo

- [[Marco de evidencia - Cirugía adulta]]
- [[Núcleo perioperatorio - Cirugía adulta]]
- [[Cirugía General - Módulo clínico]]
- [[Cirugía Digestiva - Módulo clínico]]
- [[Cirugía Colorrectal - Módulo clínico]]
- [[Cirugía de Tórax - Módulo clínico]]
- [[Cirugía Vascular - Módulo clínico]]
- [[Cirugía Plástica y Reconstructiva - Módulo clínico]]
- [[Cirugía de Trauma - Módulo clínico]]
- [[Cirugía de Mama - Módulo clínico]]
- [[Apendicitis aguda - Ficha clínica]]
- [[Colelitiasis y colecistitis aguda - Ficha clínica]]
- [[Hernia inguinal y femoral - Ficha clínica]]
- [[Hernia ventral e incisional - Ficha clínica]]
- [[Colecistitis alitiásica - Ficha clínica]]
- [[Coledocolitiasis y colangitis - Ficha clínica]]
- [[Pancreatitis aguda y necrosis pancreática - Ficha clínica]]
- [[Obstrucción de intestino delgado - Ficha clínica]]
- [[Cáncer de vía biliar hospitalizado - Ficha clínica]]
- [[Biblioteca antimicrobiana chilena]]

## Especialidades incluidas

### Confirmadas para el primer servicio quirúrgico

1. Cirugía General.
2. Cirugía Digestiva, incluida hepatobiliar y pancreática.
3. Cirugía Colorrectal.
4. Cirugía de Tórax.
5. Cirugía Vascular.
6. Cirugía Plástica y Reconstructiva.
7. Cirugía de Trauma.
8. Cirugía de Mama.

### Áreas propuestas para confirmar

Estas áreas todavía requieren decidir si serán perfiles propios o áreas internas de las especialidades confirmadas:

- Trasplante y procuramiento de órganos, probablemente en una fase posterior por su complejidad.

### Diferidas explícitamente

- Urología.
- Traumatología y Ortopedia.
- Neurocirugía.
- Otorrinolaringología.
- Oftalmología.
- Ginecología quirúrgica.
- Cirugía Endocrina: tiroides, paratiroides y suprarrenal.

### Excluida

- Cirugía Cardiovascular.
- Cirugía Bariátrica y Metabólica.

## Primera priorización patológica propuesta

Dentro del servicio confirmado, comenzar la construcción clínica por **Cirugía General y Cirugía Digestiva de adultos**, manteniéndolas como especialidades separadas. Esta propuesta se basa en que cuatro categorías quirúrgicas aparecen entre las primeras 20 causas nacionales de egreso hospitalario DEIS 2025:

| Prioridad | Patología | CIE-10 | Rango nacional 2025 | Egresos 2025 |
|---:|---|---|---:|---:|
| 1 | Colelitiasis | K80 | 1 | 62.410 |
| 2 | Apendicitis aguda | K35 | 5 | 29.982 |
| 3 | Hernia inguinal | K40 | 9 | 19.060 |
| 4 | Colecistitis | K81 | 17 | 14.848 |

Estas cuatro patologías constituyen la **Ola quirúrgica 1 propuesta**; aún no son el alcance definitivo aprobado.

### Estado documental de la Ola 1

| Patología nacional priorizada | Cobertura clínica actual |
|---|---|
| Colelitiasis / colecistitis | [[Colelitiasis y colecistitis aguda - Ficha clínica]] completa en estándar documental de 17 secciones; borrador basado en evidencia, no validado clínicamente |
| Apendicitis aguda | Ficha avanzada: [[Apendicitis aguda - Ficha clínica]] |
| Hernia inguinal/femoral | Ficha avanzada: [[Hernia inguinal y femoral - Ficha clínica]] |

La cobertura documental inicial de la Ola 1 está completa. Su contenido sigue siendo una propuesta pendiente de validación clínica y metodológica; esa validación de la biblioteca no crea un flujo de aprobación de acciones dentro de WardOS.

## Ola quirúrgica 2 propuesta

1. Obstrucción intestinal e íleo.
2. Pancreatitis aguda.
3. Coledocolitiasis y colangitis.
4. Hernias ventrales, incisionales y complicadas.
5. Diverticulitis complicada.
6. Perforación de víscera hueca.
7. Abscesos e infecciones intraabdominales.
8. Cáncer colorrectal y sus complicaciones.
9. Isquemia mesentérica.
10. Complicaciones postoperatorias.

### Estado documental — expansión oncológica hospitalaria

| Unidad | Resultado disponible | Estado |
|---|---|---|
| Cáncer de vía biliar hospitalizado | [[Cáncer de vía biliar hospitalizado - Ficha clínica]] ampliada a 17 secciones, con contraste MINSAL-internacional y contratos explícitos de sugerencias | Borrador clínico basado en evidencia; no validado para uso asistencial |

La expansión oncológica no altera la prioridad del producto: el censo, el ingreso, la visita, la evolución y los pendientes siguen siendo el núcleo del MVP.

## Patologías iniciales por especialidad incluida

El orden entre especialidades todavía no está aprobado. Dentro de cada lista, la secuencia es una **priorización clínica preliminar**.

### Cirugía General

1. Hernia inguinal.
2. Hernias ventrales, incisionales y otras patologías de pared abdominal.
3. Hernias complicadas.
4. Apendicitis aguda.
5. Infecciones y abscesos de piel o partes blandas que correspondan a Cirugía General.
6. Complicaciones postoperatorias generales.

> [!note] Asignación confirmada
> Apendicitis pertenece a Cirugía General. Pared abdominal y hernias también pertenecen a Cirugía General.

La primera ficha basada en evidencia se encuentra en [[Apendicitis aguda - Ficha clínica]].

### Cirugía Digestiva — incluye hepatobiliar y pancreática

1. Colelitiasis.
2. Colecistitis aguda.
3. Coledocolitiasis y colangitis.
4. Pancreatitis aguda y sus complicaciones.
5. Obstrucción intestinal e íleo de origen digestivo no colorrectal.
6. Perforación de víscera hueca no colorrectal.
7. Patología gástrica y esofágica quirúrgica.
8. Tumores hepáticos, biliares y pancreáticos.
9. Absceso hepático y otras infecciones hepatobiliares con manejo quirúrgico.
10. Complicaciones de procedimientos biliares, pancreáticos o digestivos.
11. Complicaciones postoperatorias digestivas.

### Cirugía Colorrectal

1. Cáncer de colon y recto.
2. Obstrucción intestinal de origen colorrectal.
3. Diverticulitis complicada.
4. Perforación colorrectal.
5. Enfermedad inflamatoria intestinal con indicación quirúrgica.
6. Isquemia y colitis grave con indicación quirúrgica.
7. Complicaciones de ostomías.
8. Dehiscencia y filtración anastomótica.
9. Absceso perianal y enfermedad perianal compleja.
10. Patología proctológica complicada.

> [!note] Asignación confirmada
> Una obstrucción intestinal causada por tumor de colon pertenece a Cirugía Colorrectal. La presentación urgente no cambia por sí sola la especialidad responsable.

## Regla de asignación de urgencias quirúrgicas

### Decisión confirmada

WardOS asignará la patología a la especialidad correspondiente según **causa, órgano o territorio anatómico**. “Urgente” describe la presentación y prioridad, pero no reemplaza la clasificación clínica.

### Ejemplos confirmados

| Presentación | Causa | Especialidad |
|---|---|---|
| Apendicitis aguda | Apéndice | Cirugía General |
| Obstrucción intestinal | Tumor de colon | Cirugía Colorrectal |

### Consecuencias para el modelo

- `Especialidad responsable` y `carácter urgente/electivo` deben ser atributos separados.
- Un síndrome inicial, como obstrucción intestinal o abdomen agudo, puede reclasificarse cuando se confirma la causa.
- La reclasificación debe conservar trazabilidad y no borrar la formulación inicial.
- Puede existir cogestión entre especialidades sin duplicar el problema clínico.
- Las sugerencias de WardOS deben utilizar la causa confirmada; si todavía está en estudio, deben declarar la incertidumbre.

### Asignaciones todavía abiertas

- Obstrucción por adherencias, hernia, tumor de intestino delgado u otras causas.
- Perforación gastroduodenal, de intestino delgado o colorrectal.
- Isquemia mesentérica.
- Abscesos intraabdominales de origen no definido.
- Trauma que compromete simultáneamente abdomen, tórax y vasos.

### Cirugía de Tórax

1. Neumotórax.
2. Hemotórax y trauma torácico.
3. Derrame pleural complicado y empiema.
4. Cáncer pulmonar con manejo quirúrgico.
5. Tumores pleurales o mediastínicos.
6. Nódulo pulmonar en estudio quirúrgico.
7. Infecciones pulmonares que requieren drenaje o resección.
8. Complicaciones de cirugía torácica.
9. Fuga aérea persistente.
10. Manejo de drenajes pleurales.

### Cirugía Vascular

1. Isquemia aguda de extremidad.
2. Enfermedad arterial periférica crónica amenazante.
3. Pie diabético con indicación quirúrgica.
4. Aneurisma aórtico no cardíaco y otros aneurismas periféricos.
5. Disección o síndrome aórtico atendido por cirugía vascular, según organización local.
6. Trombosis venosa profunda complicada.
7. Insuficiencia venosa y úlceras complejas con hospitalización.
8. Infección o falla de acceso vascular.
9. Infección de prótesis vascular.
10. Complicaciones posteriores a revascularización o amputación.

> [!warning] Límite con Cirugía Cardiovascular
> Como orientación, Vascular cubre la aorta descendente desde el istmo aórtico, distal al origen de la subclavia izquierda. La asignación es relativa a las competencias y organización de cada especialista y centro, por lo que WardOS debe mantenerla configurable y pendiente de validación institucional. Cirugía Cardiovascular permanece excluida.

### Cirugía Plástica y Reconstructiva

1. Quemaduras.
2. Infecciones complejas y necrotizantes de partes blandas.
3. Cobertura de heridas y defectos complejos.
4. Úlceras por presión con indicación quirúrgica.
5. Trauma de partes blandas.
6. Reconstrucción posterior a cáncer o trauma.
7. Complicaciones de implantes o reconstrucciones.
8. Infecciones de mano con indicación quirúrgica, según organización local.
9. Injertos y colgajos: vigilancia y complicaciones.
10. Cirugía reparadora de secuelas.

### Cirugía de Mama

1. Cáncer de mama con manejo quirúrgico.
2. Lesiones mamarias de alto riesgo o diagnóstico incierto que requieren cirugía.
3. Absceso e infección mamaria compleja.
4. Complicaciones postoperatorias de cirugía mamaria.
5. Manejo de drenajes y heridas mamarias.
6. Mastectomía y cirugía conservadora.
7. Cirugía axilar y sus complicaciones.
8. Reconstrucción inmediata o diferida, en coordinación con Cirugía Plástica.
9. Necrosis, seroma, hematoma e infección del sitio operatorio.
10. Continuidad con anatomía patológica, oncología y radioterapia.

### Cirugía de Trauma

1. Politrauma.
2. Trauma abdominal cerrado o penetrante.
3. Trauma torácico en cogestión con Cirugía de Tórax.
4. Hemorragia traumática y control de daños.
5. Lesiones esplénicas, hepáticas, intestinales o mesentéricas.
6. Heridas penetrantes.
7. Trauma vascular en cogestión con Cirugía Vascular.
8. Síndrome compartimental abdominal.
9. Abdomen abierto y reintervenciones.
10. Complicaciones infecciosas, trombóticas y nutricionales del trauma.

> [!note] Trauma no equivale a Traumatología
> Cirugía de Trauma se incluye para el manejo quirúrgico general del paciente traumatizado. Las fracturas y la cirugía musculoesquelética pertenecen a Traumatología y Ortopedia, que quedan diferidas.

## Capacidades transversales necesarias desde la primera ola

La biblioteca no debe limitarse a describir el diagnóstico. Para cada paciente quirúrgico, WardOS debe poder representar:

- Motivo y forma de ingreso: electivo o urgencia.
- Diagnóstico principal, diagnósticos en estudio y comorbilidades.
- Procedimiento indicado, realizado o pendiente.
- Fecha y día preoperatorio o postoperatorio.
- Manejo antibiótico, indicación, inicio y días acumulados.
- Dolor, tolerancia oral, náuseas y vómitos.
- Tránsito intestinal: eliminación de gases y deposiciones.
- Diuresis, balance y estado hemodinámico.
- Herida operatoria, drenajes, sondas, ostomías y accesos.
- Laboratorios e imágenes relevantes y sus tendencias.
- Profilaxis tromboembólica y medidas perioperatorias.
- Movilización, nutrición y rehabilitación.
- Complicaciones activas y riesgos vigilados.
- Objetivos diarios, criterios de alta y pendientes.
- Interconsultas solicitadas, respondidas o pendientes.

Esta lista es una **propuesta clínica para validar con el flujo real de Cirugía**.

## Estructura propuesta por fase quirúrgica

### Ingreso y decisión

- Motivo de consulta e historia del cuadro.
- Condición al ingreso, hemodinamia y severidad.
- Laboratorios e imágenes iniciales.
- Diagnóstico y alternativas en estudio.
- Decisión de manejo: observación, tratamiento médico, procedimiento o cirugía.

### Preoperatorio

- Indicación y procedimiento planificado.
- Evaluación de riesgo y comorbilidades relevantes.
- Ayuno, antibióticos y profilaxis.
- Consentimientos y evaluaciones requeridas.
- Exámenes, insumos, pabellón y otros pendientes logísticos.

### Postoperatorio

- Procedimiento efectivamente realizado y hallazgos operatorios.
- Día postoperatorio.
- Evolución clínica y examen dirigido.
- Dolor, soporte, dieta, tránsito, diuresis y movilidad.
- Herida, drenajes y dispositivos.
- Complicaciones y acciones pendientes.

### Alta y continuidad

- Objetivos y criterios de alta cumplidos o pendientes.
- Medicación e indicaciones.
- Cuidados de herida, drenajes u ostomías.
- Signos de alarma.
- Control, anatomía patológica y resultados pendientes.

## Plantilla clínica por patología — propuesta

Cada patología deberá definir, sin precompletar hallazgos:

1. Datos mínimos para comprender el ingreso.
2. Variables de gravedad y señales de alarma.
3. Laboratorios e imágenes relevantes.
4. Examen físico dirigido.
5. Objetivos de tratamiento.
6. Manejo registrado por el equipo.
7. Propuestas de WardOS basadas en guías y claramente separadas.
8. Pendientes habituales y condiciones de cierre.
9. Complicaciones a vigilar.
10. Criterios de respuesta, reevaluación y alta.

## Comorbilidad y coexistencia

El perfil quirúrgico no excluye problemas médicos. Debe admitir, entre otros:

- Diabetes y control glicémico.
- Hipertensión y cardiopatía.
- Insuficiencia cardíaca.
- Enfermedad renal aguda o crónica.
- Enfermedad respiratoria.
- Anticoagulación y riesgo hemorrágico.
- Infección y sepsis.
- Delirium, fragilidad y riesgo de caídas.
- Desnutrición y riesgo de realimentación.
- Anemia y trastornos de coagulación.

La prioridad inicial es resolver el flujo quirúrgico; estas condiciones se modelan como problemas coexistentes y posteriormente pueden adquirir módulos propios.

## Preguntas abiertas antes de aprobar la Ola 1

- ¿En qué orden se implementarán las ocho especialidades confirmadas después de General y Digestiva?
- ¿Cómo se asignarán las urgencias de causa todavía no confirmada y quién puede reclasificarlas?
- ¿Quién valida el plan diario y las propuestas incorporadas por un interno?
- ¿La unidad diaria se organiza por visita, día postoperatorio, problema o fase quirúrgica?
- ¿Qué datos del protocolo operatorio deben capturarse y cuáles solo deben consultarse?
- ¿Qué criterios de alta son comunes y cuáles dependen de cada procedimiento?
- ¿Cuáles son los pendientes que más se olvidan actualmente en Cirugía?
- ¿Cómo distribuye cada centro las patologías aórticas entre Vascular y Cardiovascular?

## Criterio propuesto para cerrar la priorización

- Validar el flujo con al menos un interno y un cirujano responsable.
- Confirmar las cuatro patologías de la Ola 1.
- Mapear el recorrido completo de un caso de urgencia y uno electivo usando datos ficticios.
- Definir el conjunto mínimo común preoperatorio, postoperatorio y de alta.
- Definir qué recomendaciones clínicas puede ofrecer WardOS y qué fuentes serán aceptadas para cada patología.

## Fuentes estadísticas

- DEIS, Egresos Hospitalarios 2025: https://repositoriodeis.minsal.cl/DatosAbiertos/EGRESOS/EGRESOS_2025.zip
- Metodología y catálogo DEIS: https://deis.minsal.cl/faqs/
- Véase [[Cobertura clínica por servicios]] para el ranking y la taxonomía general.

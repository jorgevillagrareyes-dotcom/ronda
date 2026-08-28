# Cáncer de vía biliar hospitalizado — Ficha clínica

> **Estado:** borrador clínico basado en evidencia; requiere validación local.
> **Versión documental:** 0.2 — 2026-08-09.
> **Alcance:** adultos hospitalizados con sospecha o confirmación de colangiocarcinoma intrahepático, perihiliar o distal, o cáncer de vesícula biliar. Incluye hospitalización diagnóstica, descompensación obstructiva/infecciosa, tratamiento quirúrgico y complicaciones. No reemplaza la evaluación del equipo tratante ni los protocolos del centro.
> **Regla WardOS:** toda recomendación generada es una **propuesta clínica** separada del plan escrito por el médico. Debe mostrar fundamento, fuente, fecha, supuestos, datos ausentes y contraindicaciones; nunca debe ejecutarse automáticamente.

---

## 1. Decisiones confirmadas, propuestas y preguntas abiertas

### Decisiones confirmadas del producto

- La ficha apoya la gestión longitudinal del paciente hospitalizado y la preparación de la visita.
- El plan del médico y las propuestas de WardOS se muestran en bloques distintos, con autoría y hora.
- La aplicación registra datos ingresados por el usuario; no inventa antecedentes, resultados, diagnósticos ni examen físico.
- Los valores ausentes deben distinguirse como `no registrado`, `no evaluado`, `no aplica` o `desconocido`.
- La interconsulta se representa como pendiente clínico; WardOS no la envía ni sustituye el circuito local.
- No se usarán datos reales o identificables en diseño, pruebas o demostraciones.
- No existe un flujo de supervisión o aprobación interna. La conducta clínica sigue siendo responsabilidad del equipo tratante.

### Propuestas clínicas basadas en evidencia

- Clasificar siempre el tumor por territorio: intrahepático, perihiliar, distal o vesicular. No combinar sus algoritmos quirúrgicos.
- Realizar estadificación anatómica antes de instrumentar la vía biliar cuando el estado clínico lo permita.
- Evitar el drenaje biliar preoperatorio rutinario; considerarlo de manera selectiva y coordinada con el equipo hepatobiliar.
- En colangitis, priorizar reanimación, antimicrobianos y control oportuno de la obstrucción.
- Discutir resecabilidad y estrategia en comité hepatobiliar/oncológico; esto no equivale a una aprobación dentro de WardOS.
- Registrar desde el ingreso el objetivo del stent o drenaje, territorio drenado, fecha, complicaciones y plan de revisión, cambio o retiro.

### Preguntas abiertas que no deben cerrarse sin validación

- Umbral local de bilirrubina o función hepática para proceder a cirugía.
- Volumen y función mínimos del futuro remanente hepático según parénquima, quimioterapia previa y método de medición del centro.
- Vía preferida para drenaje complejo y disponibilidad de endoscopia intervencional, radiología y cirugía hepatobiliar.
- Política local de profilaxis antimicrobiana, cultivos biliares y manejo de colonización de prótesis.
- Criterios locales de retiro de drenajes quirúrgicos y radiológicos.
- Esquemas sistémicos y biomarcadores disponibles según cobertura, autorización sanitaria y comité oncológico.

---

## 2. Mensajes de evidencia que pueden resultar contraintuitivos

1. **La ictericia obstructiva no obliga por sí sola a drenar antes de una resección.** El drenaje preoperatorio rutinario puede causar colangitis, pancreatitis, sangrado, perforación y retrasos; se reserva para indicaciones seleccionadas.
2. **En un tumor perihiliar, drenar ambos lados no es siempre mejor.** La estrategia debe priorizar el futuro remanente hepático. Se amplía el drenaje si la ictericia no mejora, aparece colangitis o el volumen drenado es insuficiente.
3. **Una prótesis no es un pendiente resuelto.** Toda prótesis biliar crea una tarea temporal: vigilar obstrucción o migración y definir cambio, retiro o destino definitivo.
4. **CA 19-9 no confirma ni excluye cáncer.** Puede elevarse por colestasis o infección, y algunas personas no lo expresan. Interpretarlo después de controlar la obstrucción cuando sea posible.
5. **La resección R0 es el único tratamiento potencialmente curativo para la mayoría de los colangiocarcinomas localizados**, pero una cirugía extensa no mejora el resultado si no logra un margen oncológico razonable o deja un remanente inseguro.
6. **En cáncer vesicular incidental no toda persona requiere nueva cirugía.** El carcinoma Tis/T1a tratado con colecistectomía completa suele no requerir rerresección; desde T1b se propone evaluación para rerresección oncológica en personas aptas y sin enfermedad diseminada.
7. **La capecitabina adyuvante es estándar aceptado pese a la complejidad estadística de BILCAP.** El análisis por intención de tratar no alcanzó su objetivo primario, pero los análisis ajustado y por protocolo y la magnitud clínica sustentaron su adopción en guías.

---

## 3. Objetivos clínicos de la hospitalización

### Objetivos transversales

- Reconocer y tratar sepsis, colangitis, falla orgánica, hemorragia o complicación posoperatoria.
- Definir con precisión la anatomía, extensión, estadio, resecabilidad y reserva funcional.
- Resolver la obstrucción solo cuando esté indicada y mediante una estrategia coherente con el tratamiento definitivo.
- Mantener nutrición, analgesia, movilidad, prevención tromboembólica y soporte funcional.
- Llegar al egreso con continuidad explícita: diagnóstico, tareas, dispositivos, alarmas, controles y responsable clínico.

### Objetivos medibles sugeridos

- Estabilidad hemodinámica y respiratoria sin deterioro progresivo.
- Foco infeccioso controlado: tendencia clínica favorable y drenaje adecuado cuando corresponde.
- Bilirrubina y pruebas hepáticas con tendencia explicada, no necesariamente normalizadas.
- Función renal, coagulación, sodio y estado nutricional evaluados y corregidos cuando procede.
- Imágenes de estadificación disponibles o justificadamente programadas.
- Histología/citología y perfil molecular solicitados cuando cambiarán conducta.
- Estrategia documentada: resección, neoadyuvancia, tratamiento sistémico, paliación o estudio adicional.
- Cada dispositivo invasivo con indicación, fecha, vigilancia y criterio de retiro/cambio.

---

## 4. Ingreso desde cero: datos mínimos y ampliados

WardOS debe abrir el episodio vacío. Ningún campo puede completarse con datos clínicos simulados salvo en un entorno de demostración explícitamente marcado.

### 4.1 Identificación clínica mínima

- Nombre o identificador ficticio en pruebas.
- Edad, sexo registral relevante para la atención y día de hospitalización.
- Servicio, unidad, cama, equipo responsable y vía de ingreso.
- Motivo de hospitalización en una frase clínica.
- Situación funcional basal y ECOG actual.
- Alergias y reacción documentada; si no se preguntó, marcar `no evaluado`.
- Voluntades anticipadas o límites de esfuerzo terapéutico, si fueron definidos por el equipo.

### 4.2 Historia del problema actual

- Fecha de inicio y cronología: ictericia, coluria, acolia, prurito, dolor, fiebre/escalofríos, baja de peso, anorexia, náuseas/vómitos.
- Episodios previos de colangitis, bacteriemia, pancreatitis o descompensación hepática.
- Método de detección del tumor y estudios previos.
- Biopsia/citología: sitio, fecha, técnica y resultado textual resumido sin reinterpretarlo.
- Cirugías previas, especialmente hepatobiliares y abdominales.
- ERCP, drenaje percutáneo, EUS u otros procedimientos: fecha, hallazgos, territorio drenado y eventos adversos.
- Terapia oncológica previa: fármaco, ciclo, fecha, respuesta y toxicidad.
- Antimicrobianos: indicación, día efectivo, cultivos y fecha prevista de reevaluación.

### 4.3 Comorbilidad y factores de riesgo

- Hepatopatía, cirrosis, colangitis esclerosante primaria, quistes de colédoco, litiasis, enfermedad inflamatoria intestinal.
- Enfermedad renal, cardiopulmonar, diabetes, fragilidad y trombosis previa.
- Anticoagulantes, antiagregantes, inmunosupresión y medicamentos hepatotóxicos.
- Tabaco, alcohol y soporte social pertinente.
- Antecedentes familiares y cánceres previos.

### 4.4 Examen físico de ingreso

- Estado general, conciencia, hidratación, perfusión y dolor.
- Signos vitales completos y requerimiento de oxígeno.
- Ictericia, excoriaciones, estigmas de hepatopatía y adenopatías palpables.
- Cardiopulmonar dirigido.
- Abdomen: inspección, dolor localizado o difuso, defensa, masa, visceromegalias, ascitis, ruidos y heridas.
- Drenajes: sitio, fijación, permeabilidad, aspecto y débito medido.
- Edema, signos de trombosis y capacidad de movilización.

### 4.5 Datos que no pueden faltar antes de sugerir manejo

- Territorio tumoral y certeza diagnóstica.
- Estado hemodinámico, sospecha de infección y disfunción orgánica.
- Bilirrubina total/directa, creatinina, INR y plaquetas.
- Imágenes disponibles y fecha.
- Presencia y tipo de stent/drenaje.
- Objetivo terapéutico propuesto por el equipo.
- Datos ausentes que podrían cambiar la recomendación.

---

## 5. Escalas y criterios estructurados

### 5.1 Colangitis aguda — criterios diagnósticos Tokyo Guidelines 2018

**A. Inflamación sistémica**

- Fiebre o escalofríos.
- Evidencia de respuesta inflamatoria: leucocitos <4.000 o >10.000/mm³ y/o PCR elevada según laboratorio.

**B. Colestasis**

- Ictericia, habitualmente bilirrubina total ≥2 mg/dL.
- Fosfatasa alcalina, GGT, AST o ALT >1,5 veces el límite superior normal.

**C. Imagen**

- Dilatación biliar.
- Evidencia de etiología: estenosis, cálculo, stent u obstrucción.

- **Sospecha:** un criterio de A más uno de B o C.
- **Diagnóstico definitivo:** uno de A, uno de B y uno de C.

La puntuación apoya, pero no reemplaza el juicio clínico. En inmunosupresión o ancianidad la respuesta inflamatoria puede ser atenuada.

### 5.2 Gravedad de colangitis — Tokyo Guidelines 2018

**Grado III: disfunción de al menos un órgano**

- Cardiovascular: hipotensión que requiere dopamina ≥5 μg/kg/min o cualquier dosis de noradrenalina.
- Neurológica: alteración de conciencia.
- Respiratoria: PaO₂/FiO₂ <300.
- Renal: oliguria o creatinina >2,0 mg/dL.
- Hepática: INR >1,5.
- Hematológica: plaquetas <100.000/mm³.

**Grado II: al menos dos de los siguientes**

- Leucocitos >12.000 o <4.000/mm³.
- Temperatura ≥39 °C.
- Edad ≥75 años.
- Bilirrubina total ≥5 mg/dL.
- Albúmina <0,7 veces el límite inferior normal.

**Grado I:** no cumple Grado II ni III.

WardOS debe mostrar los criterios cumplidos, los valores y la hora; nunca solo la etiqueta calculada.

### 5.3 Estado funcional ECOG

- 0: completamente activo.
- 1: limitación para actividad intensa, ambulatorio y capaz de trabajo ligero.
- 2: autocuidado conservado, incapaz de trabajar; activo >50% de las horas de vigilia.
- 3: autocuidado limitado; cama o sillón >50% del día.
- 4: completamente dependiente.
- 5: fallecido.

Registrar quién lo evaluó y si refleja el estado basal o una enfermedad aguda reversible.

### 5.4 Otras evaluaciones útiles, no automáticas

- SOFA/qSOFA puede complementar evaluación de sepsis, pero no sustituye la identificación clínica ni define por sí solo el drenaje.
- Child-Pugh, MELD-Na e hipertensión portal cuando existe hepatopatía crónica.
- Valoración nutricional y fragilidad preoperatoria según protocolo local.
- Riesgo tromboembólico y hemorrágico conforme a política institucional.

---

## 6. Diagnóstico, imágenes, endoscopia y patología

### 6.1 Laboratorio inicial y seriado

- Hemograma con diferencial y plaquetas.
- Bilirrubina total/directa, AST, ALT, fosfatasa alcalina, GGT, albúmina.
- Creatinina, urea, electrolitos, glucosa, calcio y magnesio según condición.
- INR/TTPa; fibrinógeno si existe sangrado o sepsis grave.
- Lactato y gasometría si hay hipoperfusión o insuficiencia respiratoria.
- Hemocultivos antes de antimicrobianos cuando no retrasa tratamiento; cultivos biliares al instrumentar si son pertinentes.
- CA 19-9 y CEA como apoyo, registrados junto con colestasis/infección; no son pruebas diagnósticas aisladas.

WardOS permitirá curvas de cualquier analito, no solo leucocitos o PCR, y mostrará valor, unidad, rango, fuente y hora. Las tendencias deben expresarse como `aumenta`, `disminuye`, `estable` o `insuficiente para tendencia`, conservando los números originales.

### 6.2 Imagen de estadificación

- **TC multifásica de tórax, abdomen y pelvis** para extensión local, vascular, ganglionar y metastásica.
- **RM hepática con MRCP** para extensión ductal y hepática, especialmente en tumores intrahepáticos/perihiliares.
- Obtener imágenes antes de la instrumentación biliar cuando sea clínicamente seguro, porque el stent y la inflamación pueden dificultar la interpretación.
- Reconstrucción vascular y volumetría del futuro remanente cuando se evalúa una resección mayor.
- PET-CT no reemplaza TC/RM; puede considerarse en escenarios seleccionados para enfermedad oculta según comité.

El informe estructurado debe registrar conductos comprometidos, relación con arteria hepática y porta, atrofia lobar, invasión hepática, ganglios, metástasis y variantes anatómicas.

### 6.3 Obtención de tejido

- No instrumentar automáticamente una lesión potencialmente resecable sin discutir la estrategia; la vía de biopsia puede afectar riesgo, rendimiento y candidaturas específicas.
- En enfermedad avanzada, obtener material suficiente para histología y perfil molecular cuando sea seguro y vaya a cambiar manejo.
- ERCP permite drenaje y cepillado/biopsia; EUS puede evaluar lesiones distales y ganglios. La indicación depende del territorio y de la estrategia oncológica.
- Registrar `muestra insuficiente` como resultado, no como ausencia de cáncer.

### 6.4 Perfil molecular en enfermedad avanzada

Propuesta: evaluar alteraciones accionables según territorio, guías vigentes y acceso local, incluyendo al menos FGFR2 e IDH1 en intrahepático, HER2, BRAF V600E, NTRK, RET, MSI/dMMR y TMB cuando corresponda. WardOS debe registrar plataforma, muestra, fecha, resultado y tratamiento potencial, sin asumir disponibilidad.

---

## 7. Clasificación anatómica y oncológica

### 7.1 Familias que deben mantenerse separadas

- **Colangiocarcinoma intrahepático (iCCA):** proximal a conductos biliares de segundo orden, masa hepática predominante.
- **Colangiocarcinoma perihiliar (pCCA):** entre conductos de segundo orden y origen del conducto cístico.
- **Colangiocarcinoma distal (dCCA):** distal al origen del conducto cístico hasta la ampolla, excluyendo cáncer ampular y pancreático.
- **Cáncer de vesícula biliar (GBC):** tumor primario vesicular; el hallazgo incidental postcolecistectomía tiene algoritmo propio.

### 7.2 Bismuth-Corlette para extensión ductal perihiliar

- I: por debajo de la confluencia.
- II: compromete la confluencia sin extenderse a conductos secundarios.
- IIIa: se extiende al conducto hepático derecho.
- IIIb: se extiende al conducto hepático izquierdo.
- IV: compromiso bilateral de conductos secundarios o multifocal.

Esta clasificación describe extensión ductal; no determina por sí sola resecabilidad porque faltan invasión vascular, atrofia, metástasis, reserva y experiencia del centro.

### 7.3 TNM y resecabilidad

- Registrar edición AJCC/UICC utilizada y TNM clínico/patológico sin mezclar ediciones.
- Documentar metástasis, ganglios regionales/no regionales, invasión vascular, volumen y calidad del remanente, posibilidad de margen R0 y estado funcional.
- `Irresecable` debe acompañarse de la razón concreta y fecha de evaluación.

---

## 8. Algoritmo diagnóstico y de manejo hospitalario

### Paso 1 — Seguridad inmediata

1. Evaluar ABC, perfusión, conciencia, diuresis, dolor y lactato cuando corresponda.
2. Si hay sepsis/choque: cultivos si no retrasan, antimicrobianos tempranos, fluidos individualizados, vasopresores y soporte de órgano conforme a protocolo.
3. Buscar colangitis, colecistitis, pancreatitis, hemorragia, perforación o falla hepática.
4. Escalar a UPC si existe disfunción orgánica, necesidad de soporte o deterioro rápido.

### Paso 2 — Definir síndrome dominante

- Obstrucción estable sin infección.
- Colangitis por obstrucción tumoral o prótesis.
- Tumor resecable en preparación quirúrgica.
- Enfermedad avanzada sintomática.
- Posoperatorio o complicación de procedimiento.

### Paso 3 — Imágenes y estrategia antes de drenar

- En persona estable, completar TC multifásica y RM/MRCP según territorio antes de ERCP/PTBD.
- En pCCA, no realizar endoterapia electiva antes de evaluación hepatobiliar cuando sea factible.
- Definir qué lóbulo será el futuro remanente y qué territorio requiere drenaje.

### Paso 4 — Decidir drenaje biliar

**Propuesta de drenaje selectivo si existe una o más de estas condiciones:**

- Colangitis o sepsis por obstrucción.
- Prurito intenso o síntomas refractarios de colestasis.
- Disfunción orgánica atribuible a obstrucción.
- Cirugía diferida o tratamiento neoadyuvante/sistémico que requiere recuperación hepática.
- Necesidad de optimizar el futuro remanente antes de hepatectomía mayor.
- Acceso diagnóstico/terapéutico definido por equipo experto.

**Evitar:** drenaje rutinario de toda ictericia, instrumentación sin mapa anatómico y prótesis sin plan temporal.

- En colangitis, ASGE favorece drenaje endoscópico sobre percutáneo cuando es factible y descompresión dentro de 48 horas; la urgencia real se individualiza por choque, anatomía y recursos.
- En pCCA complejo, la elección endoscópica o percutánea depende de anatomía y experticia. Drenar preferentemente el futuro remanente; añadir sectores si no mejora la ictericia o persiste infección.
- Registrar éxito técnico y clínico por separado.

### Paso 5 — Resecabilidad y tratamiento por territorio

#### iCCA

- Propuesta curativa: resección hepática con margen R0 y evaluación ganglionar en persona apta, con remanente funcional suficiente.
- Considerar estrategias de conversión o tratamiento sistémico en enfermedad inicialmente irresecable seleccionada, solo en comité experto.

#### pCCA

- Habitualmente exige resección biliar en bloque con hepatectomía y linfadenectomía, adaptada a extensión y anatomía; requiere centro hepatobiliar de alto volumen.
- Planificar volumetría y, si corresponde, embolización portal según remanente y protocolo.
- Como orientación contextual, BSG cita futuros remanentes aproximados de 20% en hígado normal, 30% tras quimioterapia y 40% en cirrosis; no son umbrales universales ni sustituyen evaluación funcional.

#### dCCA

- En enfermedad localizada resecable, la operación habitual es pancreatoduodenectomía con linfadenectomía regional.

#### Cáncer de vesícula

- Lesión primaria resecable: cirugía oncológica según T, extensión hepática y vía biliar.
- Hallazgo incidental Tis/T1a con colecistectomía completa: habitualmente observación.
- Desde T1b, si no hay metástasis y la persona es apta: proponer estadificación y rerresección oncológica para margen R0, habitualmente con resección hepática limitada de segmentos IVb/V o lecho y linfadenectomía portal según anatomía.
- No realizar hepatectomía mayor ni resección de vía biliar extrahepática de rutina si no son necesarias para R0.
- La adecuación ganglionar debe documentarse; consensos quirúrgicos proponen al menos seis ganglios para estadificación.

### Paso 6 — Tratamiento adyuvante

- Tras resección de colangiocarcinoma o cáncer vesicular, proponer discusión de capecitabina adyuvante durante aproximadamente 24 semanas/8 ciclos si no existe contraindicación, conforme a BILCAP y guías.
- Margen, ganglios, recuperación, función orgánica y preferencias condicionan la decisión; radioterapia/quimiorradiación se individualiza.

### Paso 7 — Enfermedad avanzada

- Primera línea estándar de referencia para pacientes candidatos: gemcitabina/cisplatino más durvalumab o pembrolizumab, con evidencia fase III; ajustar por función renal, auditiva, hepática, ECOG y acceso.
- Si progresión: individualizar segunda línea y terapias dirigidas según perfil molecular, exposición previa y guía vigente.
- Integrar control de síntomas y cuidados paliativos desde el diagnóstico avanzado, paralelamente al tratamiento oncológico.

---

## 9. Procedimientos, prótesis y drenajes

### 9.1 Contrato mínimo de registro

- Tipo: plástico, metálico cubierto/no cubierto, drenaje nasobiliar, percutáneo externo/interno-externo, drenaje quirúrgico.
- Sitio, lado y segmentos drenados.
- Indicación y objetivo.
- Fecha/hora, operador y centro.
- Hallazgos, muestras y cultivos.
- Complicaciones inmediatas.
- Plan de irrigación si aplica; nunca asumirlo.
- Fecha o condición de control, cambio, internalización o retiro.

### 9.2 Vigilancia diaria

- Dolor, fiebre, ictericia, prurito y signos peritoneales.
- Permeabilidad, fijación, fuga pericatéter y estado de piel.
- Débito por turno y 24 h, color y cambio de aspecto.
- Bilirrubina, inflamación, función renal y cultivos según cuadro.
- Nueva dilatación o colección si la evolución no es favorable.

### 9.3 Retiro: principio general

No usar un umbral de débito aislado. La propuesta de retiro combina:

1. Indicación original resuelta o dispositivo ya innecesario.
2. Evolución clínica favorable, sin sepsis ni peritonismo.
3. Débito bajo y tendencia descendente, con aspecto esperado.
4. Ausencia de fuga biliar, hemorragia o colección no controlada.
5. Imágenes o prueba de permeabilidad si el tipo de drenaje lo exige.
6. Plan del equipo que realizó el procedimiento.

**Fuga biliar poshepatectomía (ISGLS):** bilirrubina del líquido de drenaje al menos tres veces la bilirrubina sérica en o después del día posoperatorio 3, o necesidad de intervención por colección/fuga biliar. WardOS debe solicitar ambos valores con fecha y hora; no calcular si falta uno.

**Falla hepática poshepatectomía (ISGLS):** aumento de INR y bilirrubina en o después del día posoperatorio 5. Mostrar tendencia y gravedad clínica, y escalar evaluación; no confundir con colestasis aislada.

---

## 10. Seguimiento diario y preparación de la visita

### Resumen de cinco bloques

1. Identificación, edad, día de hospitalización, día posoperatorio y días efectivos de antimicrobianos.
2. Comorbilidades y problema tumoral/complicación que motiva el ingreso.
3. Historia de ingreso y evolución breve día a día, con hitos y procedimientos.
4. Laboratorios e imágenes previos y actuales, con curvas y análisis de tendencia.
5. Pendientes, objetivos, grado de cumplimiento y propuestas sobre el siguiente paso.

### Evolución SOAP asistida

**S — Subjetivo:** dolor, fiebre/escalofríos, tolerancia oral, náuseas, prurito, tránsito, sueño, movilidad y percepción del paciente.

**O — Objetivo:** signos vitales y tendencia; balance/diuresis; examen físico dirigido; laboratorios; imágenes; cultivos; débito de drenajes; medicamentos relevantes; soporte de órgano.

**A — Análisis por problemas:**

- Tumor, territorio, estadio/resecabilidad y objetivo oncológico.
- Obstrucción/colangitis y suficiencia del drenaje.
- Estado posoperatorio y complicaciones.
- Función hepática, renal, coagulación y nutrición.
- Dolor, tromboprofilaxis, movilidad y dispositivos.

**P — Plan escrito por el médico:** conducta por problema, responsable y plazo.

WardOS puede redactar un borrador usando exclusivamente datos confirmados. Cada frase generada debe enlazar a su fuente de dato; cualquier vacío queda como marcador visible, nunca se completa por inferencia.

### Examen físico diario dirigido

- General, conciencia, perfusión, hidratación e ictericia.
- Signos vitales completos y oxígeno.
- Cardiopulmonar si sepsis, sobrecarga o riesgo perioperatorio.
- Abdomen detallado y heridas.
- Drenajes uno por uno.
- Edema, trombosis y estado funcional.

El usuario puede ocultar bloques no pertinentes, pero WardOS conserva que fueron `no evaluados` o `no aplican`; ocultar no equivale a normal.

---

## 11. Complicaciones y señales de alarma

### Infecciosas y biliares

- Colangitis persistente o recurrente.
- Obstrucción, migración o colonización de stent.
- Absceso hepático o colección intraabdominal.
- Fuga biliar y biloma.

### Posprocedimiento/posoperatorias

- Pancreatitis, hemorragia o perforación post-ERCP.
- Hemorragia poshepatectomía.
- Falla hepática poshepatectomía.
- Fístula pancreática o retraso del vaciamiento después de pancreatoduodenectomía.
- Infección de sitio operatorio, dehiscencia, íleo y tromboembolismo.

### Oncológicas y sistémicas

- Progresión con dolor, anorexia, ascitis o deterioro funcional.
- Insuficiencia renal, alteraciones hidroelectrolíticas y toxicidad de tratamiento.
- Desnutrición y sarcopenia.

### Escalamiento inmediato sugerido

- Hipotensión, alteración de conciencia, hipoxemia, oliguria o lactato ascendente.
- Sangrado activo, peritonismo o dolor de rápida progresión.
- Fiebre con prótesis biliar y empeoramiento de colestasis.
- Caída marcada de hemoglobina o plaquetas, INR progresivo o disfunción multiorgánica.

Estas alertas requieren evaluación humana inmediata; WardOS no activa tratamiento ni reemplaza sistemas de emergencia.

---

## 12. Objetivos diarios y pendientes gestionables

Cada objetivo debe tener estado `pendiente`, `en curso`, `cumplido`, `diferido` o `no aplica`, además de responsable, fecha límite, dependencia y evidencia de cierre.

### Ejemplos estructurales sin datos clínicos

- Completar TC/RM antes de instrumentación — depende de estabilidad.
- Obtener hemocultivos — antes de siguiente antimicrobiano si no retrasa tratamiento.
- Reevaluar respuesta al drenaje — bilirrubina, clínica y permeabilidad a una hora definida.
- Revisar anatomía en comité hepatobiliar — adjuntar conclusión y fecha.
- Definir estrategia de tejido/perfil molecular — condicionado a objetivo oncológico.
- Retirar o cambiar dispositivo — condicionado a criterio documentado.
- Conciliación farmacológica y educación de alarmas antes del egreso.

Una tarea vencida no se elimina ni se marca automáticamente como cumplida. Transferencia o egreso exige reconciliarla como completada, transferida, diferida con justificación o cancelada con motivo, conservando historial.

---

## 13. Egreso seguro

### 13.1 Criterios clínicos propuestos

- Estabilidad compatible con manejo ambulatorio.
- Infección controlada y plan antimicrobiano definido, si corresponde.
- Dolor y náuseas controlables por vía factible.
- Alimentación/hidratación y función renal aceptables para el plan.
- Bilirrubina y pruebas hepáticas con trayectoria comprendida y seguimiento.
- Herida y dispositivos evaluados; paciente/cuidador capacitados si egresa con drenaje.

### 13.2 Función y soporte

- Movilidad segura, prevención de caídas y necesidad de rehabilitación.
- Soporte nutricional y social coordinado.
- Capacidad para obtener medicamentos, curaciones y controles.

### 13.3 Conciliación farmacológica

- Medicamentos de ingreso, cambios y motivo.
- Antimicrobiano con indicación, dosis, vía, inicio y término/reevaluación.
- Analgesia, antiemesis, anticoagulación y ajustes por función orgánica.
- Evitar instrucciones vagas como `continuar tratamiento habitual`.

### 13.4 Continuidad y alarmas

- Diagnóstico y grado de certeza.
- Procedimientos, anatomía drenada y dispositivos presentes.
- Resultados pendientes y quién los revisará.
- Control hepatobiliar/oncológico con fecha o mecanismo de coordinación.
- Plan de cambio/retiro de stent o drenaje.
- Consultar de urgencia por fiebre/escalofríos, confusión, hipotensión/síncope, dolor creciente, vómitos persistentes, sangrado, reducción brusca o salida del drenaje, aumento de ictericia o deterioro general.

---

## 14. Separación entre plan médico y propuestas de WardOS

### Plan del médico

- Texto firmado o identificado por autor y hora.
- Puede incorporar, modificar o rechazar propuestas sin flujo de aprobación dentro de WardOS.
- Las correcciones crean una nueva versión; no borran el texto previo.

### Contrato de una propuesta WardOS

Cada propuesta debe incluir:

1. **Problema al que responde.**
2. **Acción sugerida**, redactada como opción y no como orden.
3. **Fundamento clínico y fuente**, con año y enlace.
4. **Nivel/calidad de evidencia** cuando la fuente lo informe.
5. **Datos del episodio utilizados**, con fecha/hora.
6. **Datos críticos ausentes** y cómo podrían cambiar la propuesta.
7. **Contraindicaciones, riesgos y alternativas.**
8. **Vigencia documental** y advertencia si la guía está desactualizada.
9. **Estado de revisión:** nueva, leída, incorporada, modificada o descartada; esto es trazabilidad, no autorización.

### Ejemplos de contratos completos

**Propuesta A — completar imagen antes de drenaje**

- Condición: persona estable con sospecha de pCCA, sin colangitis ni disfunción orgánica.
- Sugerencia: considerar TC multifásica y RM/MRCP antes de ERCP/PTBD.
- Fundamento: mejora el mapa anatómico y evita artefactos/inflamación postinstrumentación.
- No aplicar si: la descompresión urgente es necesaria.
- Datos obligatorios: estabilidad, imágenes previas, bilirrubina, signos de infección y dispositivos.

**Propuesta B — drenaje por colangitis**

- Condición: criterios compatibles con colangitis y obstrucción.
- Sugerencia: considerar control biliar urgente o precoz, preferentemente endoscópico cuando la anatomía y los recursos lo permiten.
- Riesgos/alternativas: ERCP, drenaje percutáneo o cirugía según anatomía, experiencia y fracaso previo.
- Datos obligatorios: gravedad Tokyo, soporte de órgano, mapa anatómico, coagulación y procedimiento previo.

**Propuesta C — drenaje selectivo preoperatorio**

- Condición: pCCA potencialmente resecable sin colangitis.
- Sugerencia: evitar drenaje rutinario; discutir drenaje del futuro remanente si cirugía se difiere, existe prurito severo o se requiere optimización/neoadyuvancia.
- Incertidumbre: umbral de bilirrubina y volumen funcional son dependientes del centro.

**Propuesta D — capecitabina adyuvante**

- Condición: resección de cáncer biliar y recuperación suficiente.
- Sugerencia: discutir capecitabina por aproximadamente 24 semanas.
- Datos obligatorios: patología, margen, ganglios, ECOG, función renal/hepática, recuperación y preferencias.
- Incertidumbre: resultado primario ITT de BILCAP y aplicabilidad individual.

**Propuesta E — primera línea avanzada**

- Condición: enfermedad avanzada no resecable, candidato a terapia sistémica.
- Sugerencia: discutir gemcitabina/cisplatino más durvalumab o pembrolizumab.
- Datos obligatorios: ECOG, función renal/hepática, audición, infección controlada, interacciones y acceso.

**Propuesta F — rerresección de cáncer vesicular incidental**

- Condición: hallazgo ≥T1b, persona apta, sin metástasis.
- Sugerencia: derivar a evaluación hepatobiliar para estadificación y posible rerresección R0 con linfadenectomía.
- No inferir: extensión de resección hepática o biliar sin revisar patología, imágenes y operación inicial.

**Propuesta G — evaluar fuga biliar**

- Condición: drenaje persistente o sospechoso después de cirugía hepática.
- Sugerencia: comparar bilirrubina de drenaje y sérica en o después del día 3, valorar imagen y clínica.
- No aplicar como regla de retiro: un cociente aislado no sustituye el contexto.

---

## 15. Preguntas abiertas para revisión clínica futura

- ¿WardOS incluirá nomogramas de resecabilidad o solo variables anatómicas explícitas?
- ¿Qué edición TNM se activará por defecto y cómo se preservarán casos de ediciones previas?
- ¿Qué fuentes nacionales adicionales se aceptarán para antimicrobianos y resistencia sin convertirlas en protocolos universales?
- ¿Cómo representará disponibilidad y cobertura de terapias dirigidas en Chile sin confundir evidencia con acceso?
- ¿Qué definiciones internacionales se incorporarán para hemorragia poshepatectomía, fístula pancreática y retraso del vaciamiento?
- ¿Cuándo una propuesta clínica se considera vencida y exige revisión bibliográfica?
- ¿Qué criterios de drenaje y retiro requieren configuración institucional en vez de una regla global?
- La frontera anatómica exacta entre equipos de cirugía digestiva, tórax y vascular seguirá siendo dependiente del centro.

---

## 16. Fuentes de evidencia

### Guías y consensos principales

1. British Society of Gastroenterology. *Guidelines for the diagnosis and management of cholangiocarcinoma*. Gut. 2023/2024. https://www.bsg.org.uk/getmedia/eeb6686a-02b1-4e7d-9298-3547c9fcb972/British-Society-of-Gastroenterology-guidelines-for-the-diagnosis-and-management-of-cholangiocarcinoma.pdf
2. Vogel A, et al. *ESMO Clinical Practice Guideline interim update on the management of biliary tract cancer*. ESMO Open. 2024;9:104003. https://doi.org/10.1016/j.esmoop.2024.104003
3. EASL-ILCA. *Clinical Practice Guidelines on the management of intrahepatic cholangiocarcinoma*. J Hepatol. 2023. https://doi.org/10.1016/j.jhep.2023.03.010
4. EASL. *Clinical Practice Guidelines on the management of extrahepatic cholangiocarcinoma*. 2025. https://easl.eu/news/easl-cpgs-extrahepatic-cholangiocarcinoma/
5. Dumonceau JM, et al. *Endoscopic biliary stenting: ESGE Clinical Guideline*. Endoscopy. 2018. https://www.esge.com/assets/downloads/pdfs/guidelines/2018_a_0659_9864.pdf
6. Buxbaum JL, et al. *ASGE guideline on the management of cholangitis*. Gastrointest Endosc. 2021. https://doi.org/10.1016/j.gie.2020.12.032
7. Kiriyama S, et al. *Tokyo Guidelines 2018: diagnostic criteria and severity grading of acute cholangitis*. J Hepatobiliary Pancreat Sci. 2018. https://doi.org/10.1002/jhbp.512
8. Aloia TA, et al. *Gallbladder Cancer: expert consensus statement*. HPB. 2015. https://pmc.ncbi.nlm.nih.gov/articles/PMC4527853/

### Ensayos y definiciones

9. Primrose JN, et al. *Capecitabine compared with observation in resected biliary tract cancer (BILCAP)*. Lancet Oncol. 2019. https://pubmed.ncbi.nlm.nih.gov/30922733/
10. Oh DY, et al. *Durvalumab plus gemcitabine and cisplatin in advanced biliary tract cancer: updated TOPAZ-1*. Lancet Gastroenterol Hepatol. 2024. https://doi.org/10.1016/S2468-1253(24)00095-5
11. Kelley RK, et al. *Pembrolizumab with gemcitabine and cisplatin in advanced biliary tract cancer (KEYNOTE-966)*. Lancet. 2023. https://doi.org/10.1016/S0140-6736(23)00727-4
12. Koch M, et al. *Bile leakage after hepatobiliary and pancreatic surgery: ISGLS definition and grading*. Surgery. 2011. https://pubmed.ncbi.nlm.nih.gov/21316725/
13. Rahbari NN, et al. *Posthepatectomy liver failure: ISGLS definition and grading*. Surgery. 2011. https://pubmed.ncbi.nlm.nih.gov/21236455/

### Fuente nacional y contraste temporal

14. Ministerio de Salud de Chile. *Guía clínica: colecistectomía preventiva en adultos de 35 a 49 años*. 2014. https://diprece.minsal.cl/wrdprss_minsal/wp-content/uploads/2016/03/Colesistectomia-preventiva-adultos.pdf
15. Superintendencia de Salud. *GES: colecistectomía preventiva del cáncer de vesícula en personas de 35 a 49 años*. https://www.superdesalud.gob.cl/orientacion-en-salud/colecistectomia-preventiva-del-cancer-de-vesicula-en-personas-de-35-a-49-anos/

**Lectura crítica nacional:** la guía MINSAL disponible aborda una garantía preventiva estrecha y usa evidencia/estadificación antiguas; no constituye una guía integral del cáncer biliar hospitalizado. WardOS debe conservarla como contexto chileno y contrastarla con guías internacionales vigentes, sin presentarla como equivalente.

---

## 17. Control de actualización y auditoría documental

### Metadatos requeridos

- Responsable de revisión clínica: pendiente.
- Responsable de revisión metodológica: pendiente.
- Fecha de búsqueda: 2026-08-09.
- Próxima revisión programada: a definir; propuesta anual o antes si aparece una guía que cambie conducta.
- Fuentes revisadas: BSG, ESMO, EASL/ILCA, ESGE, ASGE, Tokyo Guidelines, ISGLS, MINSAL y Superintendencia de Salud.
- Poblaciones insuficientemente cubiertas: embarazo, trasplante, enfermedad pediátrica, insuficiencia hepática avanzada y variantes anatómicas complejas.

### Criterios para actualizar antes de plazo

- Nueva guía MINSAL o actualización GES aplicable.
- Cambio de estándar sistémico, biomarcador o indicación regulatoria.
- Nueva definición internacional de complicaciones.
- Evidencia que cambie drenaje, estrategia quirúrgica o tratamiento adyuvante.
- Hallazgo de error clínicamente relevante.

### Registro de cambios

| Versión | Fecha | Cambio | Estado |
|---|---|---|---|
| 0.1 | previo a 2026-08-09 | Esqueleto inicial de cuatro líneas | Reemplazado |
| 0.2 | 2026-08-09 | Ficha integral de 17 secciones; algoritmos, ingreso, visita, drenajes, egreso, propuestas y evidencia | Borrador para validación clínica/metodológica |

La ficha no se marca como “100%” ni “validada” mientras no exista revisión clínica independiente, control metodológico y adaptación institucional explícita.

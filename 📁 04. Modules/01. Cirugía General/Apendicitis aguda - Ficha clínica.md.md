# Apendicitis aguda - Ficha clínica

**Versión:** 0.3  
**Estado:** Borrador clínico basado en evidencia; requiere validación local  
**Población:** Adultos  
**Especialidad:** Cirugía General  
**Revisión de evidencia:** 09-08-2026

> [!danger] Uso previsto
> Esta ficha diseña apoyo a la decisión y seguimiento. No constituye por sí sola un protocolo asistencial, una indicación operatoria ni una orden médica. Toda propuesta de WardOS debe mostrar fuente, fecha, datos faltantes y validación profesional.

## 1. Decisiones confirmadas para WardOS

- Apendicitis aguda pertenece a Cirugía General.
- En adultos no embarazados, el estudio de referencia local será **TC de abdomen y pelvis con contraste intravenoso**, salvo contraindicación o situación clínica que obligue a otra conducta.
- WardOS debe incluir scores diagnósticos y una clasificación explícita de gravedad.
- El manejo escrito por el equipo y las propuestas de WardOS deben mostrarse por separado.
- Debe existir seguimiento de cualquier drenaje y apoyo para evaluar su retiro.
- Los antibióticos posoperatorios y el drenaje son decisiones clínicas que utilizarán todos los datos disponibles; WardOS mostrará recomendaciones internacionales separadas y no decidirá automáticamente.
- La recomendación de WardOS se basará primero en guías internacionales y evidencia científica. La práctica institucional solo podrá mostrarse como adaptación local identificada, nunca como sustituto silencioso de la evidencia.
- Las preguntas clínicas y criterios propuestos deben formularse desde la evidencia, no desde la costumbre de un servicio particular.

## 2. Hallazgo que modifica una propuesta inicial

La presencia de perforación, absceso o peritonitis **no implica automáticamente dejar un drenaje profiláctico** después de la apendicectomía.

- WSES 2020 recomendó contra drenajes posteriores a apendicectomía por apendicitis complicada en adultos.
- SAGES sugiere no colocar drenaje rutinario en apendicitis complicada.
- La revisión Cochrane 2025 encontró evidencia incierta de beneficio y una posible señal de daño.
- Una revisión sistemática 2025 tampoco encontró reducción de colecciones y asoció drenajes con más complicaciones y mayor estadía.

Por tanto, WardOS no debe generar la regla `peritonitis → drenaje`. Debe registrar la **indicación individual** cuando el cirujano decide utilizarlo.

## 3. Objetivos de la ficha

La ficha debe permitir responder:

1. ¿La probabilidad de apendicitis es baja, intermedia o alta?
2. ¿El paciente está estable o requiere reanimación y control de foco urgente?
3. ¿La imagen confirma apendicitis y muestra criterios de complicación?
4. ¿Cuál es el grado anatómico AAST?
5. ¿El manejo será operatorio o no operatorio, y por qué?
6. ¿Existe control de foco adecuado?
7. ¿Requiere antibióticos posoperatorios y por cuánto tiempo?
8. Si existe drenaje, ¿por qué se instaló, qué está drenando y qué impide retirarlo?
9. ¿Qué complicaciones o pendientes deben vigilarse?
10. ¿Cumple condiciones de alta y seguimiento?

## 4. Datos de ingreso

### Historia dirigida

- Hora y fecha de inicio de síntomas.
- Dolor: localización inicial, migración a fosa ilíaca derecha, intensidad y progresión.
- Anorexia, náuseas y vómitos.
- Fiebre o calofríos.
- Diarrea, constipación y síntomas urinarios.
- Episodios similares.
- Embarazo posible y fecha de última menstruación cuando corresponda.
- Cirugías abdominales previas.
- Comorbilidades, inmunosupresión y fragilidad.
- Medicamentos, anticoagulantes y antiagregantes.
- Alergias, especialmente a antimicrobianos y contraste.

### Evaluación inmediata

- Estado hemodinámico y perfusión.
- Temperatura, frecuencia cardíaca, presión arterial, frecuencia respiratoria y saturación.
- Dolor localizado versus peritonismo generalizado.
- Alteración de conciencia o disfunción orgánica.
- Sepsis o shock como problema coexistente, sin esperar el cálculo de un score diagnóstico.

### Examen físico dirigido

- Estado general e hidratación.
- Distensión abdominal.
- Dolor y sensibilidad máxima.
- Defensa: ausente, leve, moderada o intensa.
- Signos de irritación peritoneal localizada o generalizada.
- Masa palpable.
- Hernias y cicatrices cuando sean relevantes.
- Examen genitourinario, pélvico o rectal solo cuando tenga indicación clínica; no como rutina automática.

### Laboratorios propuestos

- Hemograma con leucocitos y neutrófilos.
- Proteína C reactiva.
- Creatinina, urea y electrolitos.
- Perfil hepático y lipasa cuando el diferencial lo justifique.
- Glicemia.
- Examen de orina según contexto.
- β-hCG cuando exista posibilidad de embarazo.
- Lactato, gases y coagulación si hay sepsis, shock o enfermedad grave.

WardOS debe distinguir `necesario para score`, `necesario para contraste/procedimiento` y `solicitado por diagnóstico diferencial`.

## 5. Scores recomendados

### 5.1 AIR score — score primario propuesto

La evidencia contemporánea favorece AIR y AAS sobre Alvarado en adultos. Una revisión sistemática con búsqueda hasta julio de 2024 encontró mejor discriminación de AIR que Alvarado, especialmente para apendicitis avanzada.

| Variable | Criterio | Puntos |
|---|---|---:|
| Vómitos | Sí | 1 |
| Dolor en fosa ilíaca derecha | Sí | 1 |
| Defensa o rebote | Leve | 1 |
|  | Moderada | 2 |
|  | Intensa | 3 |
| Temperatura | ≥38,5 °C | 1 |
| Leucocitos | 10,0–14,9 ×10⁹/L | 1 |
|  | ≥15,0 ×10⁹/L | 2 |
| Neutrófilos | 70–84% | 1 |
|  | ≥85% | 2 |
| PCR | 10–49 mg/L | 1 |
|  | ≥50 mg/L | 2 |

**Total:** 0–12.

### Estratificación propuesta para WardOS

- **0–3:** riesgo bajo.
- **4–8:** riesgo intermedio.
- **9–12:** riesgo alto.

Esta estratificación usa los puntos de corte apoyados por la validación y metaanálisis recientes: `>3` privilegia sensibilidad y `>8` privilegia especificidad. Debe validarse antes de uso institucional.

WardOS nunca debe usar AIR para:

- descartar sepsis o perforación en un paciente clínicamente grave;
- confirmar por sí solo el diagnóstico;
- reemplazar la evaluación del cirujano o la imagen indicada.

### 5.2 Adult Appendicitis Score — score secundario propuesto

AAS incorpora sexo/edad para la sensibilidad de la palpación, duración de síntomas, leucocitos, neutrófilos y PCR. Sus categorías originales son:

| Variable | Criterio | Puntos |
|---|---|---:|
| Dolor en cuadrante inferior derecho | Sí | 2 |
| Migración del dolor | Sí | 2 |
| Sensibilidad en cuadrante inferior derecho | Hombres y mujeres ≥50 años | 3 |
|  | Mujeres de 16–49 años | 1 |
| Defensa | Leve | 2 |
|  | Moderada o intensa | 4 |
| Leucocitos | 7,2–10,8 ×10⁹/L | 1 |
|  | 10,9–13,9 ×10⁹/L | 2 |
|  | ≥14,0 ×10⁹/L | 3 |
| Neutrófilos | 62–74% | 2 |
|  | 75–82% | 3 |
|  | ≥83% | 4 |
| PCR con síntomas <24 h | 4–10 mg/L | 2 |
|  | 11–24 mg/L | 3 |
|  | 25–82 mg/L | 5 |
|  | ≥83 mg/L | 1 |
| PCR con síntomas ≥24 h | 12–151 mg/L | 2 |
|  | ≥152 mg/L | 1 |

- **0–10:** probabilidad baja.
- **11–15:** probabilidad intermedia.
- **≥16:** probabilidad alta.

WardOS puede calcularlo como segundo score, pero su fórmula debe implementarse con pruebas unitarias porque la ponderación de PCR cambia según duración de síntomas y no es monotónica. Los límites exactos deben codificarse desde la publicación original, no desde redondeos de interfaz. No debe construirse a partir de datos incompletos sin mostrarlo.

### 5.3 Alvarado

Puede mostrarse por interoperabilidad o docencia si el hospital lo utiliza, pero **no será el score primario**: WSES ha señalado que no posee especificidad suficiente para confirmar apendicitis en adultos.

### 5.4 Score anatómico AAST — gravedad confirmada

AIR y AAS estiman probabilidad diagnóstica. La gravedad anatómica debe registrarse por separado.

| AAST | Definición | Clasificación operativa propuesta |
|---:|---|---|
| I | Apéndice inflamado e íntegro | No complicada |
| II | Apéndice gangrenoso e íntegro | Zona de definición variable; registrar como gangrenosa intacta |
| III | Perforación con contaminación local | Complicada |
| IV | Perforación con flegmón o absceso periapendicular | Complicada |
| V | Perforación con peritonitis generalizada | Complicada grave |

WardOS debe conservar cuatro perspectivas si están disponibles: impresión por TC, hallazgo operatorio, anatomía patológica y clasificación final. No debe sobrescribir una con otra.

## 6. Imagen

### Estándar propuesto para adulto no embarazado

**TC de abdomen y pelvis con contraste intravenoso.** La guía IDSA 2024 sugiere TC abdominal como imagen inicial en adultos no embarazados; el contraste IV suele ser apropiado. Una TC sin contraste también puede ser diagnóstica cuando el contraste está contraindicado.

WardOS debe registrar:

- Contraste IV utilizado, contraindicado o no administrado, con motivo.
- Visualización y diámetro apendicular.
- Engrosamiento y realce parietal.
- Cambios inflamatorios periappendiculares.
- Apendicolito.
- Gangrena o falta de realce.
- Perforación, aire extraluminal o extravasación.
- Líquido localizado o libre.
- Flegmón o absceso, con dimensiones y accesibilidad potencial a drenaje.
- Peritonitis localizada o cambios difusos.
- Diagnósticos alternativos o neoplasia sospechada.

No se propone contraste oral o rectal de rutina. La ficha debe admitir protocolos locales y TC de dosis reducida cuando esté disponible.

### Excepciones

- Embarazo: ecografía y luego RM si es no concluyente, según disponibilidad y urgencia.
- Contraindicación a contraste IV: TC sin contraste u otra estrategia acordada.
- Inestabilidad o peritonitis generalizada: la imagen no debe retrasar reanimación, evaluación quirúrgica ni control de foco cuando el equipo determine intervención urgente.

## 7. Algoritmo clínico propuesto

### Paso 1 — seguridad inmediata

Si existe shock, sepsis con disfunción orgánica o peritonitis generalizada:

- activar evaluación quirúrgica inmediata;
- reanimación y monitorización;
- antimicrobianos según protocolo de infección intraabdominal;
- decidir imagen solo si aporta sin retrasar control de foco;
- registrar AAST probable y actualizarlo tras cirugía.

### Paso 2 — probabilidad diagnóstica

- Calcular AIR como primario y AAS como secundario si los datos están completos.
- Riesgo bajo: reevaluar diagnósticos alternativos y definir observación/alta segura según clínica.
- Riesgo intermedio: imagen y reevaluación seriada.
- Riesgo alto: evaluación quirúrgica e imagen según estabilidad y protocolo adulto.

Un score bajo nunca invalida signos clínicos de gravedad.

### Paso 3 — confirmación por TC y gravedad

Clasificar:

1. No se confirma apendicitis o existe diagnóstico alternativo.
2. Apendicitis no complicada, AAST I.
3. Apendicitis gangrenosa intacta, AAST II.
4. Perforación localizada, AAST III.
5. Flegmón o absceso, AAST IV.
6. Peritonitis generalizada, AAST V.

### Paso 4 — manejo

#### AAST I — inflamada, íntegra

- Apendicectomía laparoscópica como tratamiento estándar propuesto.
- Antimicrobiano preoperatorio de dosis única con cobertura entérica según protocolo local.
- Sin antibióticos posoperatorios rutinarios cuando se confirma no complicada y existe control de foco.
- El manejo no operatorio con antibióticos puede discutirse en pacientes seleccionados, mediante decisión compartida y explicitando riesgo de fracaso/recurrencia y presencia de apendicolito.

#### AAST II — gangrenosa, íntegra

- Apendicectomía laparoscópica.
- Documentar expresamente integridad, contaminación y control de foco.
- La necesidad de antibióticos posoperatorios no debe inferirse solo de la palabra “gangrenosa”; debe seguir la definición institucional de complicada y los hallazgos operatorios.

#### AAST III — perforación con contaminación local

- Control de foco quirúrgico, usualmente laparoscópico.
- Antibióticos posoperatorios de curso corto cuando el control de foco es adecuado.
- Reevaluar si persisten fiebre, dolor, íleo, leucocitosis o disfunción orgánica.
- No usar drenaje profiláctico rutinario.

#### AAST IV — flegmón o absceso

Existen dos rutas aceptables según estabilidad, anatomía, experiencia y recursos:

- manejo operatorio con control de foco;
- manejo no operatorio seleccionado con antibióticos y drenaje percutáneo si existe colección accesible que requiere control de foco.

WardOS debe registrar la razón de la ruta escogida, tamaño/localización de la colección, factibilidad de drenaje, respuesta y plan de seguimiento. Después del manejo no operatorio debe existir estrategia para detectar neoplasia apendicular/colónica según edad, imagen, anatomía patológica y guía institucional.

#### AAST V — peritonitis generalizada

- Reanimación, antibióticos y control de foco urgente.
- Apendicectomía y manejo de contaminación según hallazgos.
- Evaluar necesidad de UPC y disfunción orgánica.
- Antibióticos posoperatorios cortos si el control de foco es adecuado; prolongación solo por indicación documentada.
- No convertir peritonitis generalizada en indicación automática de drenaje profiláctico.

## 8. Antimicrobianos

### Reglas basadas en evidencia

- Administrar una dosis preoperatoria de antimicrobiano de amplio espectro antes de la incisión.
- Apendicitis no complicada con control de foco: no continuar antibióticos posoperatorios rutinarios.
- Apendicitis complicada con control adecuado de foco: WSES 2025 favorece cursos cortos de aproximadamente **2–3 días**.
- La persistencia de signos infecciosos debe motivar reevaluación de control de foco, no prolongación automática.

### Decisión clínica y sugerencia de WardOS

WardOS no debe utilizar expresiones subjetivas como “muy complicada” para decidir antibióticos. Debe presentar los elementos que permiten fundamentar la decisión:

- grado AAST;
- perforación y extensión de la contaminación;
- absceso o flegmón;
- peritonitis localizada o generalizada;
- calidad del control de foco;
- sepsis, shock o disfunción orgánica;
- inmunosupresión y otras condiciones del huésped;
- microbiología, si existe;
- evolución clínica y de laboratorio.

La sugerencia internacional se presentará separadamente:

- no complicada con control de foco: no continuar rutinariamente;
- complicada con control adecuado de foco: curso posoperatorio corto, aproximadamente 2–3 días según WSES 2025;
- control de foco dudoso o evolución desfavorable: reevaluar la causa y el control de foco; no prolongar automáticamente sin una justificación clínica.

El clínico acepta, modifica o rechaza la sugerencia y registra la razón. Una adaptación institucional debe mostrar su fuente, aprobador y fecha. WardOS no suspende ni prescribe antimicrobianos.

La fuente chilena complementaria incorporada de manera completa por referencia es [[Biblioteca antimicrobiana chilena]]. La ficha debe extraer solo el capítulo de infección intraabdominal/apendicitis aplicable y mantener visible la necesidad de adaptación al centro.

### Datos que WardOS debe exigir

- Indicación.
- Fármaco, dosis, vía e intervalo.
- Alergias.
- Función renal y ajuste cuando corresponda.
- Hora de primera dosis y relación con la incisión.
- Día de tratamiento.
- Cultivos y susceptibilidad si existen.
- Fecha/condición prevista de suspensión.
- Razón explícita para prolongar el curso.

La selección de moléculas y dosis queda abierta hasta definir antibiograma, protocolo y formulario del establecimiento chileno objetivo.

## 9. Drenajes

### 9.1 Tipos que WardOS debe diferenciar

1. **Drenaje profiláctico quirúrgico:** instalado al finalizar apendicectomía sin una colección residual definida.
2. **Drenaje terapéutico quirúrgico:** instalado por colección, contaminación localizada o control de foco considerado incompleto.
3. **Drenaje percutáneo:** instalado bajo imagen para absceso o colección.

### 9.2 Regla de seguridad

WardOS debe advertir, sin bloquear la decisión:

> Las guías desaconsejan el drenaje profiláctico rutinario después de apendicectomía por apendicitis complicada. Documente la indicación individual si decide instalarlo.

### 9.2.1 Decisión intraoperatoria excepcional

Si el cirujano decide instalar un drenaje pese a la recomendación contra su uso rutinario, WardOS debe solicitar hallazgos verificables y una indicación terapéutica concreta:

- peritonitis localizada o generalizada;
- contaminación purulenta o fecaloidea y su distribución;
- absceso o colección residual;
- dificultad o incertidumbre del control de foco;
- calidad del lavado/aspiración según juicio operatorio;
- integridad del muñón y tejidos;
- necesidad terapéutica concreta del drenaje;
- ubicación elegida y objetivo.

La interfaz debe mostrar simultáneamente:

1. **Decisión del cirujano:** instalar o no instalar, con fundamento intraoperatorio.
2. **Sugerencia WardOS:** las guías desaconsejan el uso profiláctico rutinario, incluso en apendicitis complicada; un drenaje excepcional requiere un objetivo terapéutico documentado.

La sugerencia no debe bloquear la decisión. Si existe un protocolo institucional diferente, WardOS debe mostrarlo como adaptación local y conservar visible la recomendación internacional.

### 9.3 Registro mínimo

- Tipo de drenaje, ubicación y trayecto.
- Fecha, hora y operador.
- Indicación concreta.
- Colección o espacio objetivo.
- Sistema abierto/cerrado y aspirativo/pasivo.
- Débito por turno y 24 horas.
- Aspecto: seroso, serohemático, purulento, bilioso, fecaloideo u otro.
- Olor, permeabilidad y necesidad de irrigación.
- Dolor, eritema o filtración del sitio.
- Microbiología cuando corresponda.
- Plan y responsable de reevaluación.

### 9.4 Evaluación de retiro — síntesis de la evidencia

No se identificó un criterio validado específicamente para retirar drenajes después de apendicectomía. Las revisiones contemporáneas señalan además que faltan protocolos estandarizados de indicación y retiro. Por eso WardOS debe presentar una evaluación compuesta y declarar la incertidumbre:

| Dominio | Evaluación | Función en la decisión |
|---|---|---|
| Débito | Cantidad por turno y 24 h | Componente objetivo principal, sin umbral apendicular validado |
| Tendencia | Descendente, estable, ascendente o cese brusco | Distingue resolución de persistencia/obstrucción |
| Aspecto | Seroso, serohemático, purulento, bilioso, fecaloideo | Puede impedir retiro o exigir reevaluación |
| Permeabilidad | Funcionamiento, irrigación, acodamiento u obstrucción | Débito cero no equivale a resolución |
| Clínica | Dolor, fiebre, tolerancia, íleo, signos de sepsis | Confirma o contradice evolución favorable |
| Laboratorio | Leucocitos, PCR y otros solo si están indicados | Apoyo, no criterio aislado |
| Fístula | Sospecha clínica o confirmación | Generalmente impide retiro simple |
| Colección | Resolución clínica o por imagen cuando corresponda | Imagen no rutinaria si no aporta a la decisión |
| Decisión | Orden explícita del equipo responsable | Requisito final |

#### Qué respaldan realmente las fuentes

- Los estándares generales de drenaje percutáneo de colecciones consideran mejoría clínica y/o débito bajo; **<10 mL/24 h** es un umbral usado para catéteres percutáneos, junto con resolución clínica y, cuando corresponde, de la colección.
- Un estudio retrospectivo de apendicitis complicada utilizó líquido serohemático **<50 mL/día** para retirar el drenaje quirúrgico. Esto describe un protocolo de estudio y no constituye una recomendación validada.
- Las revisiones de apendicitis complicada favorecen evitar drenajes profilácticos y, cuando se usan selectivamente, retirarlos tan pronto como sea seguro; reconocen que falta evidencia para un umbral y momento universales.

Por tanto, WardOS no propondrá `retirar si débito <X` como regla aislada. Mostrará el tipo de drenaje y la procedencia del umbral:

- **Percutáneo terapéutico:** puede presentar `<10 mL/24 h` como referencia general, nunca como único criterio.
- **Quirúrgico:** no existe umbral internacional validado para apendicitis; requiere evaluación clínica compuesta y orden del equipo.
- **Protocolo institucional:** puede mostrarse adicionalmente si está aprobado, fechado y no oculta la evidencia internacional.

### 9.4.1 Estado de preparación para retiro

WardOS puede mostrar tres estados descriptivos:

- **No preparado:** débito alto/ascendente, contenido preocupante, deterioro, obstrucción no descartada o fístula.
- **Reevaluar retiro:** débito bajo y descendente con evolución favorable, pero falta decisión o algún criterio.
- **Retiro indicado por el equipo:** existe orden clínica explícita; el sistema nunca genera este estado por cálculo automático.

### 9.5 Alertas relacionadas con el drenaje

- Aumento brusco o cambio de aspecto.
- Contenido fecaloideo, bilioso o hemorrágico.
- Pérdida de permeabilidad con deterioro clínico.
- Salida accidental o migración.
- Fiebre, dolor o leucocitosis persistentes.
- Drenaje sin indicación vigente o sin plan documentado.

WardOS no debe ordenar retiro automáticamente. Debe mostrar criterios cumplidos, criterios faltantes y la decisión pendiente.

## 10. Seguimiento diario posoperatorio

### Estado actual

- Día posoperatorio.
- Hemodinamia y temperatura.
- Dolor y requerimiento analgésico.
- Náuseas, vómitos y tolerancia oral.
- Distensión, gases y deposiciones.
- Diuresis y balance cuando sea pertinente.
- Movilización.

### Examen físico dirigido

- Estado general y perfusión.
- Abdomen: distensión, dolor localizado/difuso, defensa o peritonismo.
- Heridas: eritema, secreción, dehiscencia y hematoma.
- Drenajes: sitio, débito, aspecto y permeabilidad.
- Signos respiratorios, trombóticos u otras complicaciones según riesgo.

### Resultados y tendencias

- Leucocitos, neutrófilos y PCR solo cuando su seguimiento esté indicado.
- Función renal y electrolitos si corresponde.
- Cultivos.
- Imágenes solicitadas por evolución desfavorable.

WardOS puede describir tendencias numéricas; el significado de mejoría o fracaso requiere validación clínica.

## 11. Complicaciones a vigilar

- Absceso o colección intraabdominal.
- Infección del sitio quirúrgico.
- Íleo posoperatorio u obstrucción.
- Fuga del muñón o fístula enterocutánea.
- Sepsis persistente por control de foco insuficiente.
- Sangrado.
- Lesión inadvertida de órgano.
- Complicaciones respiratorias o tromboembólicas.
- Reingreso por dolor, fiebre o síntomas digestivos.

## 12. Objetivos diarios propuestos

- Control de foco documentado.
- Estabilidad hemodinámica y ausencia de disfunción orgánica nueva.
- Dolor controlado con estrategia apropiada.
- Progresión de tolerancia oral.
- Movilización.
- Antibióticos con indicación y fecha de término.
- Drenaje con indicación vigente y plan de retiro, si existe.
- Resultados y anatomía patológica con responsable de seguimiento.
- Criterios de alta revisados.

## 13. Criterios de alta propuestos

- Estabilidad clínica.
- Dolor controlable con tratamiento ambulatorio.
- Tolerancia oral suficiente.
- Movilidad y función adecuadas al contexto.
- Sin signos de complicación que requieran hospitalización.
- Plan antimicrobiano definido si continúa.
- Educación sobre herida y drenaje, si excepcionalmente egresa con uno.
- Signos de alarma entregados.
- Control y pendientes asignados, incluida anatomía patológica.

## 14. Separación entre plan humano y propuestas de WardOS

### Plan del equipo

- Diagnóstico y gravedad aceptados.
- Manejo escogido.
- Procedimiento.
- Antimicrobianos.
- Drenaje y su indicación.
- Objetivos, pendientes y alta.
- Autor y validación del médico responsable.

### Propuesta de WardOS

Cada propuesta debe incluir:

- recomendación;
- fuente, año y versión;
- datos utilizados;
- datos faltantes;
- grado de certeza;
- excepciones y contraindicaciones;
- estado: no revisada, aceptada, modificada o rechazada.

## 15. Preguntas abiertas para revisión de evidencia y gobernanza

- ¿WSES 2025 mantiene AIR y AAS con la misma jerarquía y puntos de corte que la evidencia previa, o debe modificarse la implementación?
- ¿Cuál es la definición internacional más reproducible de apendicitis complicada y cómo trata AAST II gangrenosa intacta?
- ¿Qué evidencia comparativa actual define mejor la selección para manejo no operatorio?
- ¿Qué esquemas antimicrobianos recomiendan guías internacionales y cuáles requieren adaptación por resistencia local?
- ¿Qué datos respaldan seguimiento por neoplasia después de absceso/flegmón manejado sin cirugía y qué umbral de edad utiliza la guía más reciente?
- ¿Existe nueva evidencia para indicación selectiva o retiro de drenajes que permita reemplazar la actual evaluación compuesta?
- ¿Qué recomendaciones dependen legítimamente de recursos o epidemiología local y cuáles no deben modificarse?

## 16. Evidencia principal

1. WSES Jerusalem Guidelines 2025: https://doi.org/10.1001/jamasurg.2025.6218
2. IDSA 2024, imagen diagnóstica en apendicitis: https://academic.oup.com/cid/article/79/Supplement_3/S94/7706132
3. SAGES, guía de diagnóstico y tratamiento: https://www.sages.org/publications/guidelines/guideline-for-the-diagnosis-and-treatment-of-appendicitis/
4. AAST, clasificación anatómica de gravedad: https://www.aast.org/static/8cbd29cd-1e8a-4b1e-aa1069fd7498f538/Emergency-General-Surgery-Anatomic-Severity-Tables.pdf
5. Revisión sistemática AIR 2025: https://pubmed.ncbi.nlm.nih.gov/39923099/
6. Desarrollo de AAS: https://pubmed.ncbi.nlm.nih.gov/24970111/
7. Cochrane 2025, drenaje profiláctico: https://pubmed.ncbi.nlm.nih.gov/40214287/
8. Revisión sistemática de drenajes 2025: https://pubmed.ncbi.nlm.nih.gov/41384170/
9. Estándar SIR para drenaje percutáneo: https://www.sciencedirect.com/science/article/abs/pii/S1051044319310139

## 17. Control de actualización

- Revisar WSES, SAGES, IDSA y AAST al menos anualmente.
- Registrar fecha de búsqueda y cambios de recomendación.
- No declarar “guía actualizada” sin verificar versión y vigencia.
- Las reglas institucionales deben mostrar su institución, aprobador y fecha.
- Una actualización no modifica automáticamente planes activos ni decisiones ya validadas.

# Cobertura clínica por servicios

**Versión:** 0.1  
**Estado:** Taxonomía inicial para priorización  
**Corte estadístico:** Egresos hospitalarios Chile 2025  
**Última actualización:** 09-08-2026

## Propósito

Organizar la cobertura clínica futura de WardOS por servicio y subespecialidad, priorizando las causas de hospitalización observadas en Chile. Una patología puede pertenecer a más de una subespecialidad y varias patologías pueden coexistir en el mismo paciente.

## Qué está confirmado

- La cobertura se organizará por servicios clínicos y, dentro de ellos, por subespecialidades.
- Debe admitir múltiples problemas simultáneos por paciente; el servicio no determina un diagnóstico único.
- La primera cobertura debe incluir al menos las 20 causas nacionales más frecuentes de hospitalización y puede ampliarse progresivamente.
- La primera versión se enfocará en pacientes adultos.
- El primer servicio priorizado será Cirugía. Véase [[MVP Adulto - Servicio de Cirugía]].
- Dentro del primer servicio se confirmaron Cirugía General, Cirugía Digestiva, Tórax, Vascular, Plástica, Colorrectal, Cirugía de Trauma y Cirugía de Mama.
- Cirugía General y Digestiva serán módulos separados. Digestiva incluirá hepatobiliar y pancreática.
- Urología, Traumatología ortopédica, Neurocirugía y otras especialidades quirúrgicas independientes quedan para fases posteriores. Cirugía Cardiovascular queda excluida.
- Cirugía Bariátrica y Metabólica queda excluida.
- Pared abdominal y hernias pertenecen a Cirugía General.
- Cirugía Endocrina queda para una fase posterior.
- Las urgencias se asignan por causa y territorio anatómico: apendicitis a General; obstrucción por tumor de colon a Colorrectal.

## Método estadístico

Se analizaron las bases públicas disociadas de egresos hospitalarios DEIS 2023, 2024 y 2025. La unidad contada es un **egreso hospitalario**, no una persona única ni una prevalencia. El ranking usa `DIAG1`, definido por DEIS como diagnóstico principal, agregado a categoría CIE-10 de tres caracteres.

- Base 2025: 1.705.514 egresos con diagnóstico principal.
- Base 2024: 1.667.349 egresos con diagnóstico principal.
- Base 2023: 1.612.267 egresos con diagnóstico principal.
- Fuente de datos 2025: https://repositoriodeis.minsal.cl/DatosAbiertos/EGRESOS/EGRESOS_2025.zip
- Catálogo y metodología DEIS: https://deis.minsal.cl/faqs/

Como control de estabilidad, 19 de las 20 categorías principales de 2025 ya estaban entre las primeras 20 en 2023; la excepción fue coxartrosis, que pasó del rango 27 al 20. El orden exacto cambia entre años, especialmente en diagnósticos respiratorios, por lo que WardOS debe conservar el año del ranking y permitir recalibración periódica.

> [!warning] Limitación
> La base pública utilizada no contiene el servicio clínico de hospitalización. Por eso, el ranking nacional es observado; la asignación a servicios y subespecialidades es una **propuesta clínica**, no una frecuencia oficial por servicio. Las categorías CIE-10 pueden mezclar hospitalizaciones electivas, urgentes, obstétricas, oncológicas, quirúrgicas y diagnósticos de distinta especificidad.

## Primeras 30 causas nacionales por diagnóstico principal

| Rango | CIE-10 | Categoría | Egresos 2025 | % del total | Cobertura primaria propuesta |
|---:|---|---|---:|---:|---|
| 1 | K80 | Colelitiasis | 62.410 | 3,66% | Cirugía digestiva |
| 2 | O82 | Parto único por cesárea | 43.830 | 2,57% | Obstetricia |
| 3 | E66 | Obesidad | 36.327 | 2,13% | Endocrinología; Bariátrica excluida del alcance quirúrgico |
| 4 | O80 | Parto único espontáneo | 33.824 | 1,98% | Obstetricia |
| 5 | K35 | Apendicitis aguda | 29.982 | 1,76% | Cirugía General |
| 6 | J18 | Neumonía, organismo no especificado | 23.974 | 1,41% | Respiratorio / infectología / pediatría |
| 7 | N39 | Otros trastornos del sistema urinario | 20.381 | 1,20% | Nefrología / infectología / urología |
| 8 | I21 | Infarto agudo del miocardio | 20.095 | 1,18% | Cardiología / UPC |
| 9 | K40 | Hernia inguinal | 19.060 | 1,12% | Cirugía general |
| 10 | J96 | Insuficiencia respiratoria | 18.004 | 1,06% | Respiratorio / UPC |
| 11 | I50 | Insuficiencia cardíaca | 17.803 | 1,04% | Cardiología / medicina interna |
| 12 | S82 | Fractura de pierna, incluido tobillo | 16.864 | 0,99% | Traumatología |
| 13 | J35 | Enfermedades crónicas de amígdalas y adenoides | 16.080 | 0,94% | Otorrinolaringología / pediatría |
| 14 | Z51 | Otra atención médica | 15.927 | 0,93% | Oncología y otros; requiere desagregación |
| 15 | J12 | Neumonía viral | 15.146 | 0,89% | Respiratorio / infectología / pediatría |
| 16 | I63 | Infarto cerebral | 15.037 | 0,88% | Neurología / UPC |
| 17 | K81 | Colecistitis | 14.848 | 0,87% | Cirugía digestiva |
| 18 | S72 | Fractura de fémur | 14.514 | 0,85% | Traumatología / geriatría |
| 19 | J15 | Neumonía bacteriana | 14.487 | 0,85% | Respiratorio / infectología / pediatría |
| 20 | M16 | Coxartrosis | 13.249 | 0,78% | Traumatología |
| 21 | N20 | Cálculo renal y ureteral | 12.982 | 0,76% | Urología |
| 22 | D25 | Leiomioma uterino | 12.810 | 0,75% | Ginecología |
| 23 | N10 | Nefritis tubulointersticial aguda | 12.433 | 0,73% | Nefrología / infectología |
| 24 | N40 | Hiperplasia prostática | 11.742 | 0,69% | Urología |
| 25 | J34 | Otros trastornos de nariz y senos paranasales | 11.420 | 0,67% | Otorrinolaringología |
| 26 | E11 | Diabetes mellitus tipo 2 | 11.166 | 0,65% | Endocrinología / medicina interna |
| 27 | C50 | Cáncer de mama | 11.124 | 0,65% | Oncología / cirugía de mama |
| 28 | M23 | Trastorno interno de rodilla | 10.915 | 0,64% | Traumatología |
| 29 | M17 | Gonartrosis | 10.811 | 0,63% | Traumatología |
| 30 | O34 | Atención materna por anormalidad de órganos pelvianos | 10.787 | 0,63% | Medicina materno-fetal / obstetricia |

> [!note] Lectura correcta
> “Frecuente como diagnóstico principal de egreso” no equivale a “problema clínico más frecuente en sala”. Diabetes, hipertensión, delirium, lesión renal aguda y otras comorbilidades pueden ser muy frecuentes sin ocupar `DIAG1`.

## 1. Servicio de Medicina Interna

Orden propuesto dentro de cada subespecialidad. Los elementos con rango nacional aparecen como `#n`.

### Cardiología

1. Infarto agudo del miocardio (#8).
2. Insuficiencia cardíaca (#11).
3. Arritmias, especialmente fibrilación auricular.
4. Síndrome coronario agudo sin elevación del ST y angina inestable.
5. Crisis hipertensiva.
6. Valvulopatías descompensadas.
7. Endocarditis infecciosa.
8. Pericarditis y derrame pericárdico.
9. Tromboembolismo venoso y embolia pulmonar.
10. Síncope de posible origen cardiovascular.

### Enfermedades respiratorias

1. Neumonía no especificada (#6).
2. Insuficiencia respiratoria aguda o crónica reagudizada (#10).
3. Neumonía viral (#15).
4. Neumonía bacteriana (#19).
5. Exacerbación de EPOC.
6. Crisis asmática.
7. Derrame pleural y empiema.
8. Tromboembolismo pulmonar.
9. Enfermedad pulmonar intersticial descompensada.
10. Neumotórax.

### Infectología

1. Neumonía y otras infecciones respiratorias (#6, #15, #19).
2. Infección urinaria y pielonefritis (#7, #23).
3. Sepsis y shock séptico.
4. Infecciones de piel y partes blandas.
5. Infección intraabdominal.
6. Bacteriemia asociada o no a dispositivos.
7. Endocarditis infecciosa.
8. Meningitis y encefalitis infecciosa.
9. Infección osteoarticular.
10. Infecciones en inmunocomprometidos.

### Nefrología y medio interno

1. Infección urinaria / trastornos urinarios (#7).
2. Nefritis tubulointersticial aguda / pielonefritis (#23).
3. Lesión renal aguda.
4. Enfermedad renal crónica y complicaciones.
5. Hiperkalemia e hipokalemia.
6. Hiponatremia e hipernatremia.
7. Acidosis y alcalosis metabólica.
8. Síndrome nefrótico y nefrítico.
9. Sobrecarga de volumen.
10. Complicaciones de diálisis y accesos.

### Gastroenterología y hepatología

1. Hemorragia digestiva alta y manejo médico inicial de la hemorragia digestiva.
2. Pancreatitis aguda.
3. Cirrosis descompensada.
4. Hepatitis aguda y falla hepática.
5. Colangitis y obstrucción biliar no quirúrgica inicial.
6. Gastroenteritis y colitis infecciosa.
7. Enfermedad inflamatoria intestinal complicada.
8. Encefalopatía hepática.
9. Ascitis e infección del líquido ascítico.
10. Trastornos de deglución y nutrición enteral.

### Endocrinología y metabolismo

1. Obesidad (#3) y sus complicaciones médicas. Cirugía Bariátrica no forma parte del alcance quirúrgico acordado.
2. Diabetes mellitus tipo 2 (#26) y descompensaciones.
3. Cetoacidosis diabética.
4. Estado hiperosmolar hiperglucémico.
5. Hipoglucemia grave.
6. Crisis suprarrenal.
7. Tormenta tiroidea y coma mixedematoso.
8. Trastornos graves del calcio.
9. Complicaciones del pie diabético.
10. Desnutrición y síndrome de realimentación.

### Neurología

1. Infarto cerebral (#16).
2. Hemorragia intracerebral y subaracnoidea.
3. Crisis epiléptica y estatus epiléptico.
4. Delirium y alteración de conciencia de causa neurológica.
5. Meningitis y encefalitis.
6. Síndrome de Guillain-Barré.
7. Exacerbación de esclerosis múltiple.
8. Miastenia gravis descompensada.
9. Cefalea secundaria de riesgo.
10. Trastornos neurológicos funcionales una vez excluidas urgencias orgánicas.

### Hematología y oncología médica

1. Hospitalización para tratamiento antineoplásico, incluida parte de Z51 (#14).
2. Neutropenia febril.
3. Anemia sintomática o grave.
4. Trombocitopenia y sangrado.
5. Leucemias y linfomas con complicaciones.
6. Mieloma múltiple y complicaciones.
7. Trombosis asociada a cáncer.
8. Síndrome de lisis tumoral.
9. Compresión medular, hipercalcemia y otras urgencias oncológicas.
10. Complicaciones de quimioterapia e inmunoterapia.

### Reumatología e inmunología

1. Artritis séptica o inflamatoria aguda.
2. Lupus eritematoso sistémico con compromiso de órgano.
3. Vasculitis sistémica.
4. Polimialgia reumática y arteritis de células gigantes.
5. Miopatías inflamatorias.
6. Esclerosis sistémica complicada.
7. Síndrome antifosfolípido.
8. Complicaciones infecciosas de inmunosupresión.

### Geriatría y medicina hospitalaria transversal

1. Fractura de fémur en persona mayor (#18), en cogestión con traumatología.
2. Delirium.
3. Caídas y deterioro funcional agudo.
4. Polifarmacia y reacción adversa a medicamentos.
5. Fragilidad, inmovilidad y úlceras por presión.
6. Trastornos de deglución y aspiración.
7. Desnutrición y sarcopenia.
8. Demencia con descompensación conductual o médica.
9. Planificación anticipada y adecuación del esfuerzo terapéutico.

## 2. Servicio de Cirugía y especialidades quirúrgicas

### Cirugía General

1. Hernias inguinales, ventrales e incisionales.
2. Patología de pared abdominal.
3. Hernias complicadas.
4. Apendicitis aguda (#5).
5. Infecciones quirúrgicas de piel y partes blandas, según organización local.
6. Complicaciones postoperatorias generales.

### Cirugía Digestiva — incluye hepatobiliar y pancreática

1. Colelitiasis (#1).
2. Colecistitis (#17).
3. Coledocolitiasis y colangitis.
4. Pancreatitis aguda con indicación o complicación quirúrgica.
5. Obstrucción intestinal e íleo de origen digestivo no colorrectal.
6. Perforación de víscera hueca no colorrectal.
7. Patología esofagogástrica quirúrgica.
8. Patología hepatobiliar y pancreática.
9. Abscesos intraabdominales de origen digestivo.
10. Complicaciones postoperatorias digestivas.

### Cirugía colorrectal

1. Cáncer colorrectal.
2. Obstrucción o perforación colorrectal.
3. Diverticulitis complicada.
4. Enfermedad inflamatoria intestinal quirúrgica.
5. Patología proctológica complicada.
6. Complicaciones de ostomías y anastomosis.
7. Hemorragia digestiva baja que requiere manejo quirúrgico o intervencionista.
8. Hernia paraestomal.

Hepatobiliar y pancreática forma parte confirmada de Cirugía Digestiva, no un módulo separado en esta fase.

### Urología

1. Cálculo renal y ureteral (#21).
2. Hiperplasia prostática (#24).
3. Infección urinaria complicada y pielonefritis obstructiva (#7, #23).
4. Retención urinaria.
5. Cáncer de próstata, vejiga, riñón y testículo.
6. Hematuria macroscópica.
7. Torsión testicular.
8. Complicaciones de catéteres, nefrostomías y procedimientos.

### Traumatología y ortopedia

1. Fractura de pierna y tobillo (#12).
2. Fractura de fémur (#18).
3. Coxartrosis (#20).
4. Trastorno interno de rodilla (#28).
5. Gonartrosis (#29).
6. Fracturas de antebrazo, muñeca y mano.
7. Fractura de cadera en persona mayor.
8. Infección osteoarticular y de prótesis.
9. Trauma múltiple y lesiones ligamentarias.
10. Complicaciones postoperatorias ortopédicas.

### Cirugía vascular

1. Isquemia aguda de extremidad.
2. Enfermedad arterial periférica crítica.
3. Aneurisma y disección aórtica.
4. Pie diabético con necesidad quirúrgica.
5. Trombosis venosa profunda complicada.
6. Infección o falla de accesos vasculares.

Cirugía Cardiovascular no forma parte del alcance acordado. La patología aórtica deberá delimitarse por anatomía y organización institucional.

### Cirugía torácica

1. Neumotórax y hemotórax.
2. Derrame pleural complicado y empiema.
3. Tumores pulmonares, pleurales y mediastínicos.
4. Trauma torácico.
5. Complicaciones postoperatorias torácicas.

### Neurocirugía

1. Traumatismo craneoencefálico con lesión intracraneal.
2. Hemorragia intracraneal con indicación quirúrgica.
3. Tumores del sistema nervioso central.
4. Compresión medular y patología degenerativa de columna.
5. Hidrocefalia y complicaciones de derivaciones.
6. Infecciones neuroquirúrgicas.

### Otorrinolaringología

1. Enfermedades crónicas de amígdalas y adenoides (#13).
2. Trastornos nasales y sinusales (#25).
3. Abscesos profundos de cuello.
4. Epistaxis grave.
5. Obstrucción de vía aérea superior.
6. Tumores de cabeza y cuello.

### Cirugía de mama, plástica y reconstructiva

1. Cáncer de mama (#27).
2. Infecciones y abscesos mamarios complejos.
3. Quemaduras.
4. Infecciones necrotizantes de partes blandas.
5. Cobertura de heridas y úlceras complejas.
6. Complicaciones de reconstrucción o implantes.

Cirugía de Mama y Cirugía Plástica y Reconstructiva están confirmadas como especialidades del primer servicio.

### Oftalmología

1. Catarata y cirugía programada.
2. Desprendimiento de retina.
3. Glaucoma agudo o quirúrgico.
4. Trauma ocular.
5. Infecciones orbitarias o intraoculares.
6. Complicaciones postoperatorias.

## 3. Servicio de Pediatría

### Pediatría general e infectología

1. Neumonía viral, bacteriana o no especificada (#6, #15, #19).
2. Bronquiolitis e infección por VRS.
3. Gastroenteritis aguda y deshidratación.
4. Infección urinaria y pielonefritis.
5. Fiebre sin foco e infección bacteriana invasiva.
6. Meningitis y encefalitis.
7. Infecciones de piel, hueso y articulación.
8. Enfermedad de Kawasaki y síndrome inflamatorio multisistémico.

### Respiratorio pediátrico

1. Bronquiolitis.
2. Neumonía (#6, #15, #19).
3. Crisis asmática.
4. Insuficiencia respiratoria (#10).
5. Laringitis obstructiva.
6. Complicaciones de enfermedad pulmonar crónica o fibrosis quística.

### Gastroenterología y nutrición pediátrica

1. Gastroenteritis con deshidratación.
2. Dolor abdominal y apendicitis en cogestión quirúrgica (#5).
3. Hepatitis y falla hepática.
4. Enfermedad inflamatoria intestinal.
5. Hemorragia digestiva.
6. Desnutrición y trastornos de alimentación.

### Neurología pediátrica

1. Convulsión febril y epilepsia descompensada.
2. Estatus epiléptico.
3. Meningitis y encefalitis.
4. Enfermedades neuromusculares descompensadas.
5. Cefalea secundaria de riesgo.
6. Trastornos agudos del neurodesarrollo con causa médica.

### Nefrología pediátrica

1. Infección urinaria y pielonefritis (#7, #23).
2. Síndrome nefrótico.
3. Glomerulonefritis.
4. Lesión renal aguda.
5. Síndrome hemolítico urémico.
6. Trastornos hidroelectrolíticos.

### Hemato-oncología pediátrica

1. Leucemias y linfomas.
2. Neutropenia febril.
3. Tumores sólidos pediátricos.
4. Anemia grave y crisis hemolíticas.
5. Trombocitopenia y trastornos hemorrágicos.
6. Complicaciones de quimioterapia.

### Cardiología pediátrica

1. Cardiopatías congénitas.
2. Insuficiencia cardíaca.
3. Arritmias.
4. Miocarditis y pericarditis.
5. Complicaciones posquirúrgicas cardíacas.

### Endocrinología pediátrica

1. Cetoacidosis diabética.
2. Hipoglucemia grave.
3. Crisis suprarrenal.
4. Trastornos tiroideos graves.
5. Trastornos del calcio y metabolismo.

### Cirugía pediátrica y ORL

1. Enfermedad adenotonsilar (#13).
2. Apendicitis (#5).
3. Hernias y patología inguinoescrotal.
4. Invaginación y obstrucción intestinal.
5. Fimosis y parafimosis.
6. Trauma y abdomen agudo.

### Neonatología — servicio adicional indispensable

1. Prematuridad y bajo peso de nacimiento.
2. Dificultad respiratoria neonatal.
3. Sepsis neonatal.
4. Ictericia que requiere tratamiento.
5. Trastornos de adaptación y alimentación.
6. Asfixia y encefalopatía hipóxico-isquémica.
7. Malformaciones congénitas.
8. Hipoglucemia y trastornos metabólicos neonatales.

## 4. Ginecología y Obstetricia

### Obstetricia

1. Parto por cesárea (#2).
2. Parto espontáneo (#4).
3. Atención materna por anormalidades pelvianas o cicatriz uterina (#30).
4. Trastornos hipertensivos del embarazo y preeclampsia.
5. Diabetes gestacional y pregestacional.
6. Amenaza y trabajo de parto prematuro.
7. Rotura prematura de membranas.
8. Hemorragia anteparto y placenta previa.
9. Hemorragia posparto.
10. Infección puerperal y corioamnionitis.
11. Embarazo múltiple y presentación anómala.
12. Restricción del crecimiento fetal y alteraciones del bienestar fetal.

### Medicina materno-fetal

1. Preeclampsia grave y síndrome HELLP.
2. Patología médica compleja durante el embarazo.
3. Diabetes en el embarazo.
4. Cardiopatía materna.
5. Enfermedad tromboembólica.
6. Malformación o enfermedad fetal.
7. Isoinmunización y anemia fetal.
8. Riesgo de parto prematuro extremo.

### Ginecología benigna

1. Leiomioma uterino (#22).
2. Sangrado uterino anormal.
3. Endometriosis.
4. Masas anexiales y torsión ovárica.
5. Enfermedad inflamatoria pélvica y absceso tubo-ovárico.
6. Prolapso e incontinencia con manejo quirúrgico.
7. Complicaciones de procedimientos ginecológicos.

### Ginecología oncológica

1. Cáncer cervicouterino.
2. Cáncer de endometrio.
3. Cáncer de ovario y trompa.
4. Cáncer vulvar y vaginal.
5. Complicaciones del tratamiento oncológico.

### Urgencias gineco-obstétricas

1. Embarazo ectópico.
2. Aborto y sus complicaciones.
3. Hemorragia obstétrica.
4. Preeclampsia grave y eclampsia.
5. Sepsis materna.
6. Dolor pélvico agudo y torsión anexial.

## 5. Unidad de Paciente Crítico (UPC)

UPC se organiza mejor por **síndromes críticos y soportes** que por una única especialidad. La causa de ingreso puede coexistir con múltiples fallas orgánicas.

### Cuidados críticos respiratorios

1. Insuficiencia respiratoria aguda (#10).
2. Síndrome de distrés respiratorio agudo.
3. Neumonía grave (#6, #15, #19).
4. Exacerbación grave de EPOC o asma.
5. Tromboembolismo pulmonar de alto riesgo.
6. Necesidad de ventilación invasiva o no invasiva.

### Shock y sepsis

1. Shock séptico.
2. Shock cardiogénico.
3. Shock hipovolémico o hemorrágico.
4. Shock obstructivo.
5. Shock distributivo no séptico.
6. Falla multiorgánica.

### Cuidados críticos cardiovasculares

1. Infarto agudo del miocardio complicado (#8).
2. Insuficiencia cardíaca y edema pulmonar (#11).
3. Arritmias inestables.
4. Paro cardiorrespiratorio y cuidados posparo.
5. Emergencia aórtica.
6. Crisis hipertensiva con daño de órgano.

### Neurocrítico

1. Infarto cerebral con criterios de cuidado crítico (#16).
2. Hemorragia intracraneal.
3. Estatus epiléptico.
4. Traumatismo craneoencefálico grave.
5. Coma y encefalopatía grave.
6. Hipertensión intracraneana.

### Posoperatorio y trauma crítico

1. Posoperatorio de cirugía mayor de alto riesgo.
2. Politrauma.
3. Hemorragia masiva.
4. Complicaciones quirúrgicas graves.
5. Quemaduras extensas.
6. Síndrome compartimental abdominal.

### Fallas orgánicas y soporte transversal

1. Lesión renal aguda y terapia de reemplazo renal.
2. Falla hepática aguda.
3. Coagulopatía y coagulación intravascular diseminada.
4. Trastornos metabólicos y electrolíticos graves.
5. Intoxicaciones graves.
6. Soporte nutricional y prevención de complicaciones de UPC.

### UPC pediátrica y neonatal

Debe tener perfiles propios por fisiología, rangos, dosis, soportes y guías. No debe reutilizarse automáticamente el contenido de UPC adulta.

## 6. Servicios adicionales que deben contemplarse

### Urgencia hospitalaria

Es la puerta de entrada y priorización, aunque no siempre sea el servicio de hospitalización definitivo. Requiere estabilización inicial, diagnóstico sindromático, destino, reevaluaciones y pendientes de transición.

### Psiquiatría

1. Episodio depresivo grave y riesgo suicida.
2. Psicosis aguda.
3. Episodio maníaco.
4. Intoxicación, abstinencia y patología dual.
5. Trastornos de conducta alimentaria con compromiso médico.
6. Catatonía y cuadros neuropsiquiátricos complejos.

### Hematología-Oncología

Puede funcionar como unidad propia además de subespecialidad de Medicina Interna y Pediatría, por sus ciclos de tratamiento, inmunosupresión, urgencias y coordinación longitudinal.

### Cuidados paliativos

1. Control de síntomas complejos.
2. Dolor de difícil manejo.
3. Disnea, delirium, náuseas y secreciones.
4. Adecuación del esfuerzo terapéutico.
5. Planificación de alta y continuidad domiciliaria.
6. Apoyo al paciente y familia.

### Medicina física y rehabilitación

1. Recuperación posterior a accidente cerebrovascular.
2. Lesión medular y traumatismo craneoencefálico.
3. Rehabilitación postoperatoria y post-UPC.
4. Amputaciones.
5. Deterioro funcional y desacondicionamiento.
6. Manejo de disfagia, movilidad y ayudas técnicas.

## Reglas propuestas para el modelo de WardOS

- `Servicio` describe el contexto asistencial actual; no limita los problemas que pueden registrarse.
- `Subespecialidad` permite organizar contenido y guías, pero un problema puede vincularse a varias.
- `Clinical Problem` debe admitir problema principal, comorbilidades, complicaciones, riesgos y diagnósticos en estudio.
- El sistema no debe inferir que un diagnóstico está presente solo porque el paciente ocupa determinado servicio.
- Los perfiles pediátrico, neonatal, obstétrico y crítico requieren reglas propias y no simples variaciones visuales.
- La prioridad de cobertura debe combinar frecuencia nacional, riesgo, posibilidad de protocolización y carga cognitiva; frecuencia por sí sola no basta.

## Propuesta de primera cobertura clínica

> [!note] Orden de implementación confirmado
> Adultos primero; Cirugía será el primer servicio. Las olas siguientes aún no están decididas.

### Ola 1 — obligatoria por frecuencia nacional

Crear soporte mínimo para las primeras 20 categorías nacionales de la tabla, incluyendo sus subcategorías relevantes y rutas de servicio compartidas.

### Ola 2 — alta carga y riesgo hospitalario

- Sepsis y shock.
- Lesión renal aguda y trastornos hidroelectrolíticos.
- EPOC y asma exacerbados.
- Hemorragia digestiva.
- Pancreatitis aguda.
- Obstrucción intestinal.
- Delirium y caídas.
- Diabetes descompensada.
- Trastornos hipertensivos del embarazo.
- Bronquiolitis, gastroenteritis y convulsiones pediátricas.

### Ola 3 — expansión por especialidad

Completar las listas priorizadas de cada subespecialidad después de validar frecuencia por establecimiento, flujo y disponibilidad de guías aceptadas.

## Preguntas abiertas

- ¿Cómo se asignarán las urgencias cuya causa aún no está confirmada?
- ¿UPC inicial será adulta, pediátrica, neonatal o todas?
- ¿La frecuencia local del hospital objetivo podrá recalibrar el orden nacional?
- ¿Se priorizarán patologías por número de egresos, días cama, mortalidad, riesgo de omisión o una combinación?
- ¿Qué nivel CIE-10 se utilizará para la biblioteca: categoría, subcategoría o concepto clínico independiente del código?
- ¿Cómo se tratarán categorías administrativas o heterogéneas como Z51 y N39?

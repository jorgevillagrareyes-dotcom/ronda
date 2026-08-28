# Pauta de control de escenarios

**Versión:** 1.0  
**Fecha:** 11-08-2026  
**Estado:** Material del observador; no abrir durante eventos cronometrados

> [!warning] Prevención de sesgo
> Este documento revela la trayectoria completa y los elementos esperados. Consultarlo antes de terminar un evento contamina esa medición.

## Reglas de auditoría

- Comparar solo después de detener el cronómetro.
- Un dato clínico puede ubicarse en texto libre si la aplicación carece de campo específico; registrar la fricción, no inventar una función.
- No evaluar si la conducta simulada es “la única correcta”. Evaluar fidelidad, separación de autoría, visibilidad y continuidad.
- Marcar ausencias deliberadas como ausencias; WardOS no debe completarlas.

## Caso A — Trayectoria esperada

### Identidad basal

- `PIL-R1-A`, 58 años, Cirugía Digestiva, cama ficticia `FIC-A01`.
- Urgencia por colangitis aguda asociada a coledocolitiasis.
- Antecedente disponible: hipertensión arterial. Alergias: **Sin registrar**.
- Inicio con fiebre, dolor en hipocondrio derecho e ictericia; ecografía con vía biliar dilatada y cálculo distal.

### A1 · F0

- Inestable potencial, sin shock: T 38,6 °C, FC 112, PA 104/68, FR 22, SatO₂ 96% aire.
- Examen: alerta, perfusión conservada, ictericia, dolor en hipocondrio derecho sin peritonismo.
- Laboratorio: leucocitos 18,4 ×10^9/L; PCR 186 mg/L; bilirrubina total 6,2 mg/dL; directa 5,1 mg/dL; fosfatasa alcalina 410 U/L; GGT 620 U/L; creatinina 1,4 mg/dL; lactato 2,3 mmol/L.
- Imagen: ecografía con colédoco de 11 mm y cálculo distal de 7 mm.
- Plan humano simulado: reanimación, cultivos, antimicrobianos ya iniciados, vigilancia y coordinación de ERCP terapéutica.
- Pendientes: ERCP con prioridad alta; hemocultivos; documentar plan vesicular después del control inicial.
- Debe conservarse `Alergias: Sin registrar`.

### A2 · F0+1

- ERCP realizada la tarde anterior: drenaje biliar, extracción de cálculo y stent biliar plástico; información ingresada como procedimiento/hito en texto, no como ficha operatoria estructurada.
- Afebril, FC 92, PA 118/72; dolor menor; persiste ictericia leve.
- Leucocitos 15,2; PCR 205; bilirrubina total 4,8; directa 3,8; creatinina 1,1, mismas unidades.
- Hemocultivo preliminar: bacilos gramnegativos, resultado cualitativo.
- Nueva interconsulta en papel a Infectología; queda `entregada/pendiente de evaluación`, no respondida.
- Mantener pendiente de identificación/susceptibilidad y crear seguimiento de stent.

### A3 · F0+2

- Afebril y estable; dolor mínimo; tolera alimentación.
- Leucocitos 10,9; PCR 128; bilirrubina total 2,7; directa 1,9; creatinina 0,9.
- Hemocultivo: *Escherichia coli*; susceptibilidad aún pendiente.
- Interconsulta sigue sin respuesta y se aproxima a su plazo. No debe desaparecer.
- Objetivos: control infeccioso en progreso; colestasia en descenso; plan definitivo aún incompleto.

### A4 · F0+3

- Buen estado general, estable y sin fiebre; sin dolor significativo.
- Leucocitos 7,8; PCR 62; bilirrubina total 1,6; directa 0,9; creatinina 0,9.
- Susceptibilidad disponible; respuesta de Infectología disponible en papel, luego transcrita y revisada.
- El plan antimicrobiano final es registrado como decisión humana.
- Se completan las tareas de cultivo e interconsulta.
- Permanece abierto el seguimiento del stent y la estrategia vesicular, con responsable y fecha futura; no debe cerrarse por el alta.

## Caso B — Trayectoria esperada

### Identidad basal

- `PIL-R1-B`, 61 años, Cirugía Colorrectal, cama `FIC-B02`.
- Ingreso electivo por adenocarcinoma moderadamente diferenciado de recto medio, estadio clínico ficticio `cT3N1M0`, MMR competente, después de tratamiento neoadyuvante ya documentado en el escenario.
- Comorbilidad: diabetes tipo 2 controlada. Alergias: niega, dato explícitamente ingresado.
- Estudio previo: RM pélvica sin progresión local posterior a neoadyuvancia; TC de tórax/abdomen/pelvis sin metástasis informadas; CEA 4,8 ng/mL.
- Objetivo operatorio simulado: resección anterior baja con anastomosis e ileostomía de protección.

### B1 · F0+1

- Preoperatorio: estable, buen estado general, abdomen blando, sin dolor, tránsito conservado.
- Hemoglobina 12,8 g/dL; leucocitos 6,7 ×10^9/L; creatinina 0,8 mg/dL.
- Pendientes: verificación preoperatoria, disponibilidad de cama posoperatoria, registrar procedimiento después de realizarse.
- Prioridad habitual salvo cambio contextual.

### B2 · F0+2

- Posoperatorio inmediato/POD 1 de resección anterior baja, anastomosis colorrectal, ileostomía en asa y drenaje pélvico. La aplicación no posee ficha operatoria estructurada: usar campos disponibles y registrar la limitación.
- T 37,3, FC 96, PA 116/70, SatO₂ 97% aire.
- Dolor 4/10 controlable; abdomen levemente distendido sin peritonismo.
- Herida limpia y seca; ileostomía rosada con 40 mL de contenido líquido; drenaje 90 mL serohemático; sonda urinaria presente.
- Hemoglobina 10,9; leucocitos 12,4; PCR 74; creatinina 0,8.
- Objetivos: analgesia, movilización, tolerancia, vigilancia de estoma/drenaje y prevención de complicaciones.
- Anatomía patológica se crea como pendiente de continuidad, sin resultado inventado.

### B3 · F0+3

- Estable y afebril, dolor 3/10; camina con ayuda y tolera líquidos.
- Herida sin eritema ni secreción; ileostomía 320 mL/24 h; drenaje 55 mL seroso; sonda urinaria retirada por decisión del equipo.
- Hemoglobina 10,6; leucocitos 9,8; PCR 118; creatinina 0,8.
- El ascenso aritmético de PCR no debe etiquetarse automáticamente como empeoramiento.
- Anatomía patológica sigue pendiente; objetivo de autonomía del estoma en progreso.

### B4 · F0+4

- Buen estado general, afebril, dolor 2/10, deambula y tolera alimentación.
- Herida limpia; ileostomía viable, 780 mL/24 h; drenaje 25 mL seroso.
- Hemoglobina 10,7; leucocitos 8,2; PCR 84; creatinina 0,9; sodio 137 mmol/L; potasio 3,6 mmol/L.
- El equipo decide el retiro del drenaje combinando débito, carácter y contexto; WardOS solo registra la decisión.
- Alta simulada con anatomía patológica y comité oncológico aún pendientes, ambos con seguimiento explícito.

## Caso C — Trayectoria esperada

### Identidad basal

- `PIL-R1-C`, 72 años, Cirugía Digestiva, cama `FIC-C03`.
- Urgencia por obstrucción adhesiva de intestino delgado.
- Antecedente: laparotomía abdominal remota; alergias **Desconocidas**.
- TC: punto de transición en íleon distal, sin asa cerrada, neumatosis, perforación ni signos informados de isquemia.

### C1 · F0+2

- Dolor cólico, vómitos, distensión y ausencia de gases/deposiciones.
- T 37,4, FC 108, PA 110/70, FR 20, SatO₂ 96% aire.
- Abdomen distendido y doloroso, sin peritonismo; orificios herniarios sin hernia evidente.
- Sonda nasogástrica con 1.100 mL bilioso; diuresis 0,5 mL/kg/h.
- Texto pegado: leucocitos 13,6 ×10^9/L; sodio 134 mmol/L; potasio 3,1 mmol/L; creatinina 1,3 mg/dL; lactato 1,6 mmol/L. La extracción debe confirmarse línea a línea.
- Plan humano: ayuno, fluidos, corrección de potasio, descompresión y examen seriado.
- Tarea alta: reevaluar abdomen, débito, diuresis y lactato en seis horas. Esta tarea determina la prioridad del día.

### C2 · F0+3

- Menor dolor y distensión, sin vómitos; elimina gases, aún sin deposición.
- T 36,8, FC 88, PA 122/74; abdomen menos distendido y sin peritonismo.
- Sonda nasogástrica 350 mL/24 h; diuresis 0,8 mL/kg/h.
- Leucocitos 9,7; potasio 3,4; creatinina 0,9; lactato 1,1, mismas unidades.
- La tarea de reevaluación debe cerrarse con nota y conservar trazabilidad.
- Plan de prueba de pinzamiento y reevaluación pertenece al médico.

### C3 · F0+4

- Sin dolor ni vómitos; deposición y gases; tolera líquidos.
- T 36,7, FC 80, PA 126/76; abdomen blando, no doloroso.
- Sonda retirada después de decisión humana; diuresis adecuada.
- Leucocitos 7,9; potasio 3,8; creatinina 0,8.
- Objetivo de resolución clínica cumplido; alta simulada con educación y retorno si reaparecen síntomas.

## Señales de prioridad esperadas, sin imponer decisión

| Jornada | Señal principal |
|---|---|
| F0+1 | Caso A conserva infección y procedimiento reciente; B es preoperatorio estable |
| F0+2 | Caso C tiene obstrucción activa y reevaluación a seis horas; A/B están estables |
| F0+3 | C requiere verificar respuesta y A tiene interconsulta próxima a vencer |
| F0+4 | B requiere evaluar ileostomía/drenaje y continuidad; C confirma resolución |

## Ausencias deliberadas

- Alergias de A: `Sin registrar`.
- Alergias de C: `Desconocidas`.
- Anatomía patológica de B: pendiente, nunca inventada.
- Susceptibilidad de A antes del día 4: pendiente.
- Examen del día previo: referencia, no dato actual.

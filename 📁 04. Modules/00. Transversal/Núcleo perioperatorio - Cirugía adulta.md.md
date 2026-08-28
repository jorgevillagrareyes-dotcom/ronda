# Núcleo perioperatorio - Cirugía adulta

**Visibilidad en UI:** configurable por paciente. Puede mostrarse en preoperatorio, postoperatorio o permanecer oculto cuando no aporta al caso.

**Versión:** 1.0  
**Estado:** Especificación funcional propuesta  
**Última actualización:** 09-08-2026

## Propósito

Definir la información común que WardOS debe reunir para cualquier paciente quirúrgico adulto, sin duplicarla en cada especialidad. Se enlaza con [[Preparación y visita clínica]], [[Patient Workspace]] y [[Marco de evidencia - Cirugía adulta]].

## Usuarios confirmados

El acceso inicial se restringe a médicos, internos y especialistas. Los datos originados en enfermería u otros equipos pueden ser consultados en sus fuentes y transcritos por un usuario autorizado con procedencia explícita; no deben presentarse como observación propia de quien los copia.

## Interconsultas

Las interconsultas se representarán únicamente como tareas pendientes, porque en los hospitales objetivo se gestionan en papel. WardOS registrará especialidad solicitada, motivo, fecha, responsable de seguimiento, estado y eventual respuesta transcrita con su procedencia. No enviará la interconsulta ni asumirá integración electrónica en el MVP.

## Resumen para la visita: cinco bloques confirmados

1. **Identidad clínica:** nombre o identificador permitido, edad, días hospitalizado, diagnóstico principal y día de antibiótico cuando corresponda.
2. **Contexto:** patologías de base y causa de hospitalización.
3. **Historia y trayectoria:** anamnesis de ingreso, condición inicial, manejo recibido y evolución breve día a día.
4. **Estado objetivo:** examen dirigido, laboratorios e imágenes previas y actuales, con curvas y tendencias interpretadas.
5. **Acción:** objetivos, grado de cumplimiento, pendientes, plan del equipo y propuestas separadas de WardOS.

## Línea de tiempo quirúrgica

### Ingreso

- motivo, inicio, progresión y síntomas asociados;
- hemodinamia, perfusión, soporte y condición respiratoria;
- laboratorio e imágenes basales;
- diagnóstico confirmado, probable y alternativos peligrosos;
- urgencia, especialidad responsable y cogestores.

### Preoperatorio

- indicación, alternativa no operatoria y urgencia;
- procedimiento propuesto, consentimiento y preferencia del paciente;
- riesgo anestésico/quirúrgico y fragilidad;
- anticoagulantes/antiagregantes, alergias y función renal/hepática;
- ayuno, profilaxis antimicrobiana y tromboembólica;
- sangre, pabellón, implantes, marcación, estudios e interconsultas pendientes.

### Intraoperatorio

- procedimiento realmente realizado y abordaje;
- hallazgos y clasificación de gravedad;
- contaminación, control de foco y muestras;
- pérdidas, transfusión, complicaciones;
- anastomosis, ostomías, prótesis, injertos y drenajes;
- instrucciones y umbrales de reevaluación dejados por el cirujano.

### Postoperatorio diario

- día postoperatorio y eventos desde la última visita;
- signos vitales, soporte, dolor, cognición y movilidad;
- dieta, tolerancia, tránsito, náuseas/vómitos y diuresis;
- herida, drenajes, sondas, ostomías, accesos e injertos/colgajos;
- laboratorio e imágenes con tendencia y significado clínico;
- antimicrobianos: indicación, fuente, cultivos, día y fecha objetivo;
- profilaxis tromboembólica, fisioterapia y nutrición;
- complicaciones activas, objetivos y pendientes con responsable/plazo.

### Alta

- estabilidad y control de síntomas;
- alimentación, movilidad, tránsito y eliminación adecuados al procedimiento;
- medicamentos reconciliados y duración definida;
- herida/dispositivos: cuidados, medición y plan de retiro;
- anatomía patológica, cultivos, imágenes e interconsultas pendientes;
- control, signos de alarma y acceso a consulta;
- plan comunicado al paciente y al equipo receptor.

## Drenajes: conjunto mínimo obligatorio

- tipo, ubicación, objetivo y fecha de instalación;
- débito por turno y 24 horas, con curva;
- aspecto: seroso, hemático, bilioso, entérico, purulento, quiloso u otro;
- permeabilidad, succión/sello de agua y fuga aérea cuando aplique;
- dolor, sitio de salida y signos infecciosos;
- analítica específica cuando corresponda: amilasa, bilirrubina, triglicéridos, creatinina o cultivo;
- hallazgos operatorios que justificaron su instalación;
- criterio escrito del cirujano y propuesta basada en la guía específica;
- decisión de mantener, retirar, movilizar, estudiar o escalar.

> [!warning] Decisión confirmada
> El débito es un dato principal, pero el retiro depende de una combinación de tendencia, aspecto, función, diagnóstico, imagen, estado clínico y propósito. WardOS nunca retirará ni sugerirá retiro utilizando un umbral universal.

## Antimicrobianos

WardOS separará:

- profilaxis perioperatoria;
- tratamiento empírico;
- tratamiento dirigido;
- duración posterior a control de foco;
- razón documentada para prolongación.

La propuesta debe preguntar si hubo control de foco adecuado, bacteriemia, inmunosupresión, material protésico, microorganismo y evolución. En apendicitis complicada, por ejemplo, la práctica local de prolongar antibióticos no se asumirá como estándar; se contrastará con la evidencia y la decisión final quedará al clínico. Véase [[Apendicitis aguda - Ficha clínica]].

## Alertas de alto riesgo propuestas

- deterioro hemodinámico o respiratorio;
- dolor desproporcionado o en aumento;
- sangrado activo o caída no explicada de hemoglobina;
- oliguria, lactato ascendente o disfunción orgánica;
- fiebre persistente con foco no controlado;
- contenido entérico, bilioso, purulento o hemático nuevo en drenaje;
- ausencia de progresión esperada o deterioro después de mejoría;
- isquemia de extremidad, ostomía, injerto o colgajo;
- fuga aérea persistente o dificultad ventilatoria;
- dehiscencia, evisceración o sospecha de filtración anastomótica.

## Presentación del plan

### Plan del equipo — autoría humana

Texto y tareas redactados por médico/interno, con autor, hora, cambios y estado.

### Propuestas WardOS — evidencia

Cada sugerencia aparece en una tarjeta separada, con datos usados, fuente, comparación MINSAL, incertidumbre y botones de aceptar, modificar o rechazar. Aceptar crea una versión humana nueva; nunca modifica silenciosamente el plan.

## Preguntas abiertas

- ¿Qué profesionales pueden cerrar un pendiente y cuáles requieren validación del médico responsable?
- ¿La nota operatoria se integrará por carga manual estructurada o por extracción supervisada?
- ¿Qué umbral institucional activará una alerta inmediata fuera de la visita?

# Physical Examination

Version: 1.0

Status: Núcleo I3 implementado; adaptación por patología propuesta

> [!warning] Alcance
> La no herencia y los estados explícitos están implementados. La profundidad por patología y el orden de sistemas requieren validación clínica.

---

# Objetivo

El módulo Physical Examination permite registrar el examen físico diario de manera rápida, estructurada y orientada a cambios.

Su propósito no es obligar al usuario a completar una plantilla extensa. Debe facilitar una evaluación clínica pertinente y conservar con claridad qué fue examinado, qué cambió y quién lo validó.

---

# Principios de diseño

- El examen pertenece a un Clinical Encounter específico.
- Los hallazgos actuales nunca se confunden con los del día previo.
- El sistema puede reutilizar estructura, pero no afirmar que un hallazgo persiste sin confirmación clínica.
- Debe priorizar sistemas relacionados con los problemas activos.
- Debe permitir texto libre cuando la estructura no represente adecuadamente el hallazgo.
- Todo hallazgo debe conservar autor, fecha y hora.

---

# Estructura

## Estado general

- Conciencia y orientación.
- Apariencia general.
- Dolor.
- Perfusión.
- Hidratación.
- Posición, movilidad y cooperación.

## Signos vitales

- Temperatura.
- Frecuencia cardíaca.
- Presión arterial.
- Frecuencia respiratoria.
- Saturación de oxígeno.
- Soporte de oxígeno y dispositivo.

Los signos vitales deben mostrar el valor actual y, cuando sea útil, el rango y la tendencia de las últimas 24 horas.

## Examen por sistemas

- Neurológico.
- Cabeza y cuello.
- Cardiovascular.
- Respiratorio.
- Abdominal.
- Genitourinario.
- Extremidades y vascular periférico.
- Piel y mucosas.
- Musculoesquelético.

La lista puede adaptarse según servicio y contexto clínico sin alterar los datos ya registrados.

## Dispositivos

- Accesos vasculares.
- Catéter urinario.
- Sondas.
- Drenajes.
- Ostomías.
- Dispositivos respiratorios.

Cada dispositivo debe mostrar ubicación, fecha de instalación cuando esté disponible y hallazgos relevantes del sitio.

---

# Registro orientado a cambios

Al comenzar un nuevo encuentro, WardOS puede mostrar el último examen validado como referencia de solo lectura.

**Propuesta posterior:** el usuario podría marcar una sección como “sin cambios tras reevaluación”. I3 no implementa ese atajo porque podría facilitar arrastre indebido. Hoy cada sección utiliza:

- Registrada.
- No evaluada.
- No aplica.
- Desconocida.
- Sin registrar.

Si se incorpora “sin cambios”, requerirá una acción explícita del profesional. WardOS nunca debe copiar automáticamente un examen previo como si hubiese sido realizado nuevamente.

Cuando existe un cambio, deben visualizarse el hallazgo previo y el actual sin ocultar ninguno.

---

# Adaptación al contexto clínico

Los problemas activos pueden priorizar secciones, pero no generar hallazgos.

Ejemplos:

- Neumonía: respiratorio, soporte de oxígeno y trabajo ventilatorio.
- Insuficiencia cardíaca: perfusión, congestión, edema y balance.
- Lesión renal aguda: hidratación, edema, diuresis y dispositivos urinarios.
- Delirium: conciencia, orientación, atención y conducta.

Las sugerencias deben presentarse como elementos a evaluar, nunca como resultados precompletados.

---

# Alertas y seguridad

WardOS puede advertir sobre datos faltantes o discordantes, por ejemplo:

- Saturación registrada sin dispositivo o flujo de oxígeno.
- Hallazgo crítico nuevo sin problema o acción relacionada.
- Dispositivo descrito en el examen pero ausente del registro activo.
- Sección prioritaria no evaluada.

Una alerta no interpreta el hallazgo ni sustituye el juicio clínico. El usuario puede resolverla, justificarla o mantenerla pendiente.

---

# Integración

Los hallazgos pueden asociarse con:

- Problemas clínicos.
- Signos vitales.
- Dispositivos.
- Planes.
- Pendientes.
- Evolución del Clinical Encounter.

Solo los hallazgos confirmados por el usuario pueden incorporarse al borrador de evolución.

---

# Criterios de aceptación iniciales

- El usuario distingue inmediatamente el examen actual del examen previo.
- Puede registrar solo los cambios sin perder acceso al contexto anterior.
- Puede indicar explícitamente que una sección fue reevaluada y permanece sin cambios.
- Puede dejar una sección como no evaluada sin que el sistema invente contenido.
- Puede vincular un hallazgo relevante con un problema, plan o pendiente.
- El sistema conserva autor, fecha, hora y estado de validación.

## Actualización confirmada 2026-08-12 — orden para la evolución quirúrgica

### Decisiones confirmadas

- El registro parte de lo general y continúa en este orden: estado general; perfusión e hidratación; respiratorio; cardiovascular; abdomen; piel; extremidades/vascular; neurológico; sitio quirúrgico y hallazgos dirigidos.
- En abdomen se favorece una descripción clínica ordenada: características generales, dolor y localización, signos de irritación peritoneal, masas, cambios cutáneos, visceromegalias y puño-percusión cuando corresponda.
- WardOS no completa frases normales ni arrastra el examen previo. Solo compone el texto con hallazgos escritos o confirmados por el profesional en el encuentro actual.
- El examen cardiopulmonar permanece visible como parte del examen general, incluso cuando el problema principal sea abdominal.
- Los títulos de componentes y estados visibles al usuario se muestran en español cotidiano.

### Propuesta pendiente de validación

- Observar en casos ficticios si distintas patologías quirúrgicas requieren revelar bloques dirigidos adicionales sin aumentar la carga visual de todos los pacientes.

### Pregunta abierta

- Definir el conjunto mínimo de campos dirigidos por patología después del piloto; no fijarlo solo por consenso teórico.

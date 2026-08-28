# Clinical Encounter

Version: 1.0

Status: Contrato I3 implementado en el piloto 0.4.0

> [!warning] Alcance
> Implementado y probado solo con pacientes ficticios. La selección final de campos y el orden clínico requieren validación del fundador en Cirugía y luego en otros servicios.

---

# Objetivo

Un Clinical Encounter representa una evaluación clínica de un paciente durante un período declarado explícitamente. No equivale necesariamente al día calendario ni a las últimas 24 horas.

Constituye la unidad de trabajo diaria del médico.

Una evolución asistida podrá originarse desde uno o más encuentros confirmados en I4. En I3, el encuentro estructura hechos y evaluaciones del período sin generar texto clínico autónomo.

## Decisiones confirmadas e implementadas en I3

- Tipos: ingreso, evaluación diaria, evento, preoperatorio, postoperatorio y otro.
- Estados: `DRAFT → CONFIRMED`; toda modificación posterior crea una nueva versión y estado `CORRECTED`.
- Autor, inicio y fin del período, versión, motivo de corrección e historial son trazables.
- Un encuentro nuevo nace sin componentes. No copia examen físico, signos vitales, subjetivo ni observaciones previas.
- El examen físico anterior puede mostrarse en un bloque separado de solo referencia, advirtiendo que no fue copiado.
- Los borradores se guardan en el servidor y sobreviven a la recarga.
- Estados de dato: `MISSING`, `RECORDED`, `NOT_EVALUATED`, `NOT_APPLICABLE`, `UNKNOWN`.
- Componentes implementados: subjetivo, signos vitales/soporte, examen físico estructurado y libre, balance, alimentación, tránsito intestinal, movilidad y observaciones de dispositivos.
- Heridas, drenajes, sondas, ostomías y accesos son dispositivos dinámicos; cada período puede registrar características y débito.

---

# Flujo clínico conceptual

El trabajo alrededor de un encuentro se comprende en siete etapas. I3 implementa el registro estructurado; la composición de evolución corresponde a I4.

1. Revisión previa
2. Evaluación del paciente
3. Integración clínica
4. Identificación de cambios
5. Plan terapéutico
6. Pendientes
7. Evolución

---

# 1. Revisión previa

Antes de evaluar al paciente se revisa:

- Historia resumida
- Problemas activos
- Eventos desde ayer
- Signos vitales
- Balance hídrico
- Diuresis
- Deposiciones
- Laboratorios
- Medicación administrada
- Evoluciones de otros equipos
- Interconsultas

---

# 2. Evaluación del paciente

Corresponde al examen clínico directo.

Incluye:

- Entrevista
- Síntomas actuales
- Examen físico
- Estado funcional

---

# 3. Integración clínica

El médico responde mentalmente:

- ¿Cómo está hoy?
- ¿Qué cambió?
- ¿Qué mejoró?
- ¿Qué empeoró?
- ¿Cuál es el principal problema hoy?

WardOS nunca responde estas preguntas.

Solo organiza la información necesaria.

---

# 4. Identificación de cambios

Se registran únicamente los cambios relevantes respecto al día previo.

Ejemplos:

- Suspendió oxígeno.
- Apareció fiebre.
- PCR disminuyó.
- Nueva lesión cutánea.
- Mejor tolerancia oral.

---

# 5. Plan terapéutico

Debe quedar estructurado en:

- Medicamentos
- Antibióticos
- Exámenes
- Procedimientos
- Interconsultas
- Nutrición
- Rehabilitación
- Alta

---

# 6. Pendientes

Lista de acciones que deben completarse posteriormente.

Ejemplos:

- Esperar TAC.
- Esperar hemocultivos.
- Conversar con cirugía.
- Reevaluar creatinina.

---

# 7. Evolución

La evolución escrita corresponde al resultado final del Clinical Encounter.

El usuario puede escribirla directamente o partir de un [[Borrador de evolución asistida]] construido con la información estructurada del encuentro.

- El médico sigue siendo autor del contenido.
- Cada frase generada debe poder vincularse con su dato fuente.
- Un dato ausente se omite o se señala como faltante; nunca se completa por inferencia.
- El borrador puede usar SOAP u otra plantilla definida por servicio.
- El usuario revisa, corrige y registra la versión interna.
- La versión interna puede copiarse como base al sistema hospitalario, que continúa siendo la fuente oficial.

# Bloque perioperatorio de WardOS 0.9.0

## Propósito y límite

El bloque perioperatorio reúne la información que el equipo necesita para preparar, seguir y presentar una cirugía durante una hospitalización. Es una herramienta de gestión y continuidad. No sustituye la ficha clínica, el consentimiento informado, la evaluación anestésica, la lista de chequeo institucional ni el registro operatorio; tampoco decide si una persona está apta para cirugía.

WardOS solo muestra estados y textos ingresados por el profesional. La expresión “informado como completado” significa exactamente eso: alguien lo registró en WardOS. No constituye firma, certificación, autorización ni comprobación independiente.

## Decisión de arquitectura

Se implementó como **módulo independiente dentro de la ficha del paciente**, con acceso principal propio entre Evolucionar y Visita. No se agregó al ingreso porque una misma hospitalización puede contener cero, una o varias operaciones y porque la información cambia antes y después de cada procedimiento. Tampoco se incorporó dentro de cada evolución: el SOAP consume una instantánea trazable del módulo, pero no es su fuente de verdad.

Cada proceso quirúrgico tiene:

- guardado progresivo;
- versión optimista para impedir sobrescrituras silenciosas;
- historial completo de instantáneas;
- auditoría de creación y actualización;
- aislamiento por equipo;
- estados y transiciones explícitos;
- integración de solo lectura en Modo visita;
- incorporación al SOAP únicamente como información o plan escrito por el profesional.

## Criterio utilizado para seleccionar campos

Un campo se incluyó solo si cumple al menos una de estas condiciones:

1. identifica inequívocamente el procedimiento que se está coordinando;
2. permite conocer la fase y el siguiente hito sin leer toda la ficha;
3. hace visible un bloqueo o riesgo que puede interrumpir el flujo;
4. conserva información operatoria necesaria para la continuidad posoperatoria;
5. representa un elemento recurrente de seguridad perioperatoria, pero puede registrarse sin que WardOS afirme cumplimiento institucional.

Se evitó convertir recomendaciones clínicas en campos obligatorios. NICE recomienda complementar la evaluación clínica con herramientas de riesgo validadas y mantener componentes pre, intra y posoperatorios; por eso WardOS admite “herramienta y resultado” como texto, sin escoger un score por el usuario. La OMS y MINSAL estructuran la lista quirúrgica en momentos institucionales de entrada, pausa y salida; WardOS registra únicamente el estado informado de esa lista y no duplica sus ítems ni permite completarla dentro de la aplicación.

## Campos que aparecen siempre

“Siempre visible” significa que la ficha muestra el campo aun cuando diga **Sin registrar**. No significa que el dato sea obligatorio para guardar.

| Campo | Razón para mantenerlo visible |
|---|---|
| Estado perioperatorio | Ubica el proceso como planificado, preparado, postergado, realizado, cancelado o cerrado. |
| Procedimiento planificado o realizado | Distingue procesos coexistentes dentro de la misma hospitalización. |
| Indicación | Conserva el motivo escrito por el profesional sin inferirlo desde diagnósticos. |
| Urgencia | Ordena expectativas temporales; incluye “sin registrar” y no se adivina. |
| Sitio o lateralidad | Reduce ambigüedad de coordinación sin reemplazar la marcación ni verificación institucional. |
| Fecha programada | Permite preparar el siguiente hito. |
| Fecha realizada y día posoperatorio | Sitúa la evolución después de la operación; el día se calcula solo si existe fecha. |
| Bloqueos o pendientes para avanzar | Expone lo que impide continuar sin convertirlo automáticamente en aprobación. |
| Próximo hito | Responde qué sigue para ese proceso. |

El único contenido exigido al crear un proceso es el **procedimiento planificado**. Los demás valores permanecen nulos o “sin registrar”; WardOS no completa preparación, consentimiento, urgencia ni fechas por defecto.

## Campos de preparación preoperatoria

Se muestran bajo una sección desplegable:

- evaluación anestésica: sin registrar, pendiente, informada como completada o no aplica;
- observaciones anestésicas registradas;
- consentimiento: mismo contrato de estado informado;
- lista institucional: mismo contrato de estado informado;
- plan de ayuno;
- manejo antitrombótico perioperatorio;
- plan de profilaxis antimicrobiana;
- plan de prevención de tromboembolismo venoso;
- preparación sanguínea prevista;
- evaluación de riesgo, incluyendo herramienta y resultado cuando el profesional los conoce;
- riesgos críticos anticipados;
- bloqueos actuales.

Los planes son texto humano. WardOS no calcula dosis, tiempos de suspensión, indicaciones de profilaxis ni disponibilidad de hemoderivados.

## Campos operatorios y posoperatorios

Se muestran bajo una segunda sección desplegable:

- procedimiento efectivamente realizado;
- inicio y término;
- hallazgos operatorios;
- eventos o complicaciones intraoperatorias informadas;
- pérdida sanguínea estimada en ml;
- muestras registradas;
- drenajes registrados;
- destino posoperatorio;
- indicaciones posoperatorias escritas por el profesional;
- próximo hito;
- motivo de cancelación cuando corresponda.

Para pasar a **Realizada** se exige procedimiento realizado y fecha/hora de inicio. Para pasar a **Cancelada** se exige motivo. Estas son validaciones de integridad del registro, no criterios de aptitud clínica.

## Estados y transiciones

```text
Planificada → Preparada / Postergada / Realizada / Cancelada
Preparada  → Planificada / Postergada / Realizada / Cancelada
Postergada → Planificada / Cancelada
Realizada  → Seguimiento cerrado
Cancelada o cerrada → estado terminal
```

Una ficha terminal puede corregir sus textos conservando el mismo estado y creando una nueva versión. No se elimina ninguna revisión.

## Integración con Evolución y Modo visita

- Modo visita muestra procedimiento, estado, urgencia, fecha, día posoperatorio, bloqueos y próximo hito.
- El SOAP puede incluir información operatoria en Objetivo y planes perioperatorios en Plan.
- Cada frase conserva referencia al registro perioperatorio y su versión.
- Si el SOAP aún no fue editado, los cambios perioperatorios lo actualizan.
- Desde la primera edición humana, WardOS no vuelve a sobreescribir el SOAP.
- No se generan diagnósticos, recomendaciones ni tareas automáticas.

## Fuentes de criterio

- [OMS — Manual de implementación de la Lista de Verificación de Seguridad Quirúrgica](https://www.who.int/publications/i/item/9789241598590)
- [OMS — Recursos de cirugía segura](https://www.who.int/teams/integrated-health-services/quality-of-care-and-patient-safety/patient-safety-guidance-and-tools/safe-surgery/tool-and-resources)
- [MINSAL Chile — Norma técnica sobre aplicación de lista de chequeo para la seguridad de la cirugía](https://www.minsal.cl/wp-content/uploads/2023/11/2012.-Norma-Tecnica-sobre-aplicacion-de-lista-de-chequeo-para-la-seguridad-de-la-cirugi....pdf)
- [NICE NG180 — Perioperative care in adults](https://www.nice.org.uk/guidance/ng180/chapter/Recommendations)
- [NICE QS216 — Assessment of perioperative risk](https://www.nice.org.uk/guidance/QS216/chapter/quality-statement-2-assessment-of-perioperative-risk)

Las fuentes orientan qué información conviene hacer visible. WardOS no reproduce algoritmos terapéuticos ni declara cumplimiento de esas normas.

# Propuestas de manejo clínico

**Versión:** 0.1  
**Estado:** Capacidad deseada; diseño clínico abierto  
**Última actualización:** 09-08-2026

## Intención confirmada de producto

WardOS debe permitir consultar por separado:

1. **Plan del equipo tratante:** plan escrito por el médico, interno u otro integrante autorizado, con autoría y estado de validación visibles.
2. **Propuestas de WardOS:** posibles próximos pasos de manejo basados en guías clínicas vigentes.

La segunda capa es apoyo a la decisión. No reemplaza el juicio profesional, no prescribe y no modifica automáticamente el plan del equipo.

## Principio evidence-first

La recomendación base de WardOS se construye desde la mejor evidencia científica y las guías internacionales vigentes. No se deriva de costumbres locales ni de la preferencia de un usuario individual.

Una adaptación institucional puede añadirse cuando existan diferencias de recursos, microbiología, regulación o gobernanza, pero debe:

- identificarse como adaptación local;
- citar protocolo, institución, versión, aprobador y fecha;
- conservar visible la recomendación internacional;
- explicar el motivo de la diferencia;
- no degradar silenciosamente una recomendación de seguridad.

## Distinción obligatoria

| Aspecto | Plan del equipo | Propuesta de WardOS |
|---|---|---|
| Origen | Profesional identificado | Sistema, a partir de datos y fuentes declaradas |
| Autoridad | Según rol y validación clínica | Ninguna hasta revisión profesional |
| Presentación | Plan clínico registrado | Sugerencia claramente rotulada |
| Cambio del tratamiento | Conforme al flujo y permisos del equipo | Nunca de forma automática |
| Trazabilidad | Autor, fecha, hora y cambios | Fuentes, versión, fecha, datos utilizados y generación |

## Requisitos de seguridad propuestos

- Mostrar siempre que la propuesta fue generada por WardOS y no validada todavía.
- Citar la guía, sociedad u organismo, versión y fecha que sustentan cada propuesta.
- Indicar la población y el contexto clínico a los que aplica la recomendación.
- Mostrar los datos del paciente utilizados y señalar datos críticos faltantes.
- Expresar incertidumbre, contraindicaciones, excepciones y conflictos entre guías cuando correspondan.
- No generar propuestas si faltan datos indispensables o si el caso queda fuera del alcance validado.
- Exigir revisión profesional antes de incorporar una propuesta al plan.
- Registrar aceptación, modificación o rechazo, sin convertir la aceptación en una orden automática.
- Evitar que el interno interprete la propuesta como autorización del médico responsable.
- Permitir reportar una propuesta incorrecta, desactualizada o insegura.
- Cuando una práctica local difiera de una guía internacional, mostrar ambas con su procedencia, priorizando la evidencia como recomendación base y sin convertir automáticamente la diferencia en una alerta de error.
- Pedir que decisiones basadas en términos subjetivos como “muy complicado” o “muy sucio” se fundamenten con hallazgos clínicos u operatorios observables.

Estos requisitos son **propuestas iniciales de seguridad** y deberán revisarse con responsables clínicos, legales, de privacidad y de seguridad del paciente.

## Flujo propuesto

1. WardOS presenta el plan humano vigente sin alterarlo.
2. El usuario solicita o abre propuestas de manejo.
3. WardOS verifica si dispone del contexto mínimo requerido.
4. Presenta opciones fundamentadas, sus fuentes y sus límites.
5. El profesional puede descartar, editar o llevar una propuesta al borrador del plan.
6. La propuesta solo se convierte en plan humano mediante una acción explícita y atribuible.
7. Cuando el rol o la institución lo requieran, el médico responsable revisa o valida el cambio.

Si la decisión del equipo difiere de la sugerencia basada en guías, WardOS conserva ambas, solicita una justificación proporcional al riesgo y evita repetir advertencias una vez reconocidas, salvo que aparezcan datos nuevos.

Este flujo es una **propuesta**, no una decisión cerrada.

## Ambigüedades clínicas y de producto

### Qué significa “manejo”

Puede abarcar evaluación adicional, exámenes, monitorización, tratamiento farmacológico, procedimientos, interconsultas, prevención de complicaciones y criterios de alta. No se ha decidido qué categorías podrá proponer WardOS.

### Qué significa “guía actualizada”

Debe definirse qué fuentes son aceptables, cómo se revisa su vigencia, quién aprueba su incorporación, con qué frecuencia se actualizan y cómo se responde ante guías contradictorias o adaptaciones locales.

### Nivel de personalización

No está definido si WardOS solo recuperará recomendaciones aplicables de una guía o si sintetizará una propuesta individual combinando problemas, comorbilidades, función renal, alergias, tratamientos, objetivos y preferencias.

### Roles y responsabilidad

Solo médicos, internos y especialistas podrán solicitar y ver propuestas. Toda sugerencia incorporada al plan debe ser aprobada por el médico tratante y conservar autoría, decisión y cambios. Queda por definir si un interno puede preparar una aceptación pendiente de firma o si solo el tratante puede ejecutarla.

### Alertas y omisiones

Debe definirse si WardOS puede sugerir activamente una evaluación no solicitada o si las propuestas aparecerán únicamente cuando el usuario las pida.

## Preguntas abiertas prioritarias

- ¿Con qué patologías o decisiones clínicas debería comenzar esta capacidad?
- ¿WardOS debe proponer medicamentos y dosis, o comenzar por evaluación, monitorización e interconsultas?
- ¿Qué fuentes o sociedades científicas se consideran autorizadas?
- ¿Se usarán guías internacionales, nacionales, institucionales o una jerarquía entre ellas?
- ¿Quién valida clínicamente una guía antes de habilitarla en WardOS?
- ¿Qué datos mínimos debe exigir el sistema antes de proponer manejo?
- ¿Debe funcionar solo bajo solicitud del usuario durante el MVP?
- ¿Qué propuestas de un interno deben ser aprobadas por el médico responsable?

La priorización inicial de patologías y servicios se mantiene en [[Cobertura clínica por servicios]].

La ficha [[Apendicitis aguda - Ficha clínica]] constituye el primer caso de aplicación y debe utilizarse para validar trazabilidad de fuentes, clasificación de gravedad, separación del plan humano y manejo de recomendaciones controvertidas.

## Fuera de alcance hasta nueva decisión

- Emitir órdenes médicas automáticamente.
- Modificar tratamientos sin confirmación profesional.
- Presentar una propuesta de WardOS como si fuera parte del plan humano.
- Utilizar una fuente sin identificación y vigencia verificables.

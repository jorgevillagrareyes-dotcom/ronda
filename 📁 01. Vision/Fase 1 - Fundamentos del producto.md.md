# Fase 1 - Fundamentos del producto

**Versión:** 0.1  
**Estado:** En definición  
**Última actualización:** 09-08-2026

## Objetivo de la fase

Establecer el problema, alcance, usuarios, límites y criterios de valor que orientarán las fases posteriores. Esta nota es el mapa de decisiones de Fase 1; las especificaciones de dominio y UI-UX existentes continúan como borradores hasta ser validadas contra estos fundamentos.

## Decisiones confirmadas

### Producto y contexto

- WardOS es un sistema de asistencia y gestión del paciente hospitalizado.
- Debe ser aplicable a Medicina Interna, Cirugía y otros servicios con pacientes hospitalizados.
- Durante el MVP funciona de forma independiente del sistema hospitalario.
- La primera versión se enfocará en patologías de adultos y comenzará por el Servicio de Cirugía.
- El primer piloto será individual.
- El primer piloto se implementará como aplicación web, diseñada para funcionar correctamente desde un teléfono. La decisión entre aplicación web instalable, aplicación móvil nativa u otra forma de distribución definitiva queda abierta.
- Los incrementos I0 a I6 y el primer piloto utilizarán exclusivamente pacientes ficticios inventados para la simulación.
- El banco inicial de casos ficticios incluirá tanto hospitalizaciones quirúrgicas de urgencia como electivas.
- El primer alcance quirúrgico incluirá Cirugía General, Cirugía Digestiva, Tórax, Vascular, Plástica, Colorrectal, Cirugía de Trauma y Cirugía de Mama. General y Digestiva serán módulos separados; Digestiva incluirá hepatobiliar y pancreática. Cirugía Cardiovascular y Bariátrica quedan excluidas; otras especialidades quirúrgicas se abordarán posteriormente.
- Pared abdominal, hernias y apendicitis se asignan a Cirugía General. Las urgencias se clasifican por causa y anatomía; por ejemplo, una obstrucción por tumor de colon corresponde a Colorrectal. Cirugía Endocrina queda para una fase posterior.

### Usuarios y colaboración

- Los usuarios iniciales son internos de medicina y médicos generales.
- En esta etapa, el acceso estará restringido a médicos, internos y especialistas. Enfermería y otros profesionales no ingresarán directamente a WardOS.
- Un comité clínico gobernará y actualizará la biblioteca de recomendaciones. Las sugerencias son informativas: WardOS no las ejecuta ni exige un estado de aprobación dentro de la aplicación; el médico decide fuera del sistema si las incorpora a su manejo.
- El uso puede ser individual al inicio, pero el producto debe diseñarse para colaboración en equipo.
- Los integrantes autorizados deben conocer cambios y pendientes.
- WardOS debe conservar autoría y trazabilidad del trabajo de médicos e internos, sin crear un módulo formal de supervisión, firma o aprobación.

### Problemas prioritarios

1. Pendientes olvidados.
2. Preparación insuficiente o ineficiente de la visita.
3. Información dispersa entre equipos.

### Prioridad funcional

- El objetivo principal de WardOS es la gestión del trabajo clínico hospitalario.
- La biblioteca de evidencia y las sugerencias son un complemento importante, pero no deben dominar ni bloquear el flujo de gestión.
- El núcleo debe funcionar aun cuando las sugerencias estén deshabilitadas. Véase [[ADR-002 - Gestión primero]].
- La evolución diaria siempre pertenece al médico que la registra. WardOS puede construir un borrador completo a medida que el usuario llena datos estructurados, pero no inventa hallazgos ni reemplaza la revisión y edición del autor.
- La evolución de WardOS es una herramienta interna y debe producir un texto suficientemente completo para servir como base de la evolución en el sistema hospitalario oficial.
- El laboratorio admitirá ingreso individual, paneles y texto pegado; no estará limitado a un catálogo fijo.
- El análisis y el plan se organizan principalmente por problemas clínicos.
- WardOS ofrecerá una presentación breve y una presentación completa para la visita, ambas derivadas de los mismos datos confirmados.
- El bloque perioperatorio será configurable por paciente: puede mostrarse u ocultarse según el contexto clínico.

### Seguridad del proceso de diseño

- No se utilizan datos reales ni identificables de pacientes durante el diseño, las demostraciones o las pruebas de concepto.

## Propuestas de producto por validar

### Propuesta de valor

WardOS reúne el contexto clínico actual y el trabajo pendiente de cada paciente para que el usuario llegue mejor preparado a la visita y el equipo sepa qué cambió, qué falta y quién debe actuar.

### Trabajo principal del usuario

Al hacerse cargo de pacientes hospitalizados, el usuario necesita reconstruir rápidamente su situación, priorizar la jornada y asegurar que las acciones acordadas se completen, incluso cuando participan varias personas o equipos.

### Primer ciclo de valor

1. Preparar la visita a partir de cambios y pendientes.
2. Revisar al paciente y actualizar su situación.
3. Convertir el plan en acciones trazables.
4. Comunicar cambios y trabajo restante.
5. Registrar la evolución diaria y mantener continuidad entre jornadas.

### Hipótesis de alcance del MVP

- Lista de pacientes hospitalizados gestionada manualmente.
- Ingreso manual de pacientes nuevos con contexto de hospitalización.
- Vista resumida por paciente centrada en cambios, problemas y pendientes.
- Priorización manual de la ronda al inicio de la jornada.
- Registro diario de síntomas, signos vitales, examen físico, laboratorio, evaluación y plan.
- Curvas de laboratorio por fecha para reconocer progresión.
- Generación asistida de un borrador SOAP editable y trazable.
- Texto completo listo para revisar y copiar como base al sistema hospitalario, sin presentarlo como registro oficial.
- Pendientes con estado, responsable y plazo o condición de cierre.
- Registro de actividad suficiente para reconocer autoría y cambios.
- Resumen de visita preparado y validado por el usuario.

Estas funciones constituyen la dirección prioritaria del MVP y requieren validación con usuarios antes de cerrar el alcance contractual.

La traducción de estas hipótesis a capacidades, flujos, exclusiones y criterios verificables se mantiene en [[Especificación funcional construible del MVP]]. Su línea base sigue siendo una **propuesta para congelar**, no una decisión confirmada por el solo hecho de estar especificada.

## Fuera de alcance confirmado del MVP

- Integración con el sistema hospitalario.

Se confirmó como intención de producto que WardOS muestre el plan humano y pueda proponer manejo basado en guías vigentes. No se ha confirmado que esta capacidad forme parte del MVP ni su alcance clínico. Tampoco se ha confirmado que diagnóstico asistido, prescripción, generación de evolución o alertas clínicas automáticas formen parte del MVP.

La generación automática autónoma de una evolución permanece fuera de alcance. Sí se confirma la generación **asistida** de un borrador basado exclusivamente en datos introducidos o confirmados por el médico.

## Preguntas abiertas prioritarias

### Flujo clínico

- Se confirmó que la visita requiere identificación y tiempo de hospitalización; patologías de base y causa de ingreso; historia y trayectoria hospitalaria; resultados actuales y previos con tendencias; estado y examen físico actual; tratamientos, objetivos y progreso; pendientes, posible interconsulta y próximos pasos. Véase [[Preparación y visita clínica]].
- Se confirmaron cinco grupos prioritarios al abrir al paciente: identificación y tiempo; contexto clínico; historia y trayectoria; resultados y tendencias; y acción. Falta definir el detalle visible dentro de cada grupo.
- ¿Cuál es la unidad de trabajo: visita diaria, turno, evaluación clínica, problema o una combinación?
- ¿Qué cambios deben destacarse y quién decide su relevancia clínica?
- ¿Qué significa que un pendiente esté completado: acción ejecutada, resultado revisado, decisión tomada o cierre comunicado?

### Roles, autoría y responsabilidad

- ¿Quién puede crear, asignar, editar, validar, reabrir y cerrar pendientes?
- No habrá un flujo formal de aprobación clínica dentro de WardOS. Falta definir qué ediciones requieren confirmación adicional, solo para prevenir errores de registro.
- ¿Cómo se representa la responsabilidad cuando una tarea pertenece a un equipo o tercero?
- ¿Qué roles, además de internos y médicos generales, participan en el flujo inicial?

### Colaboración y continuidad

- ¿Qué cambios justifican notificación activa y cuáles solo deben aparecer en el registro de actividad?
- ¿Cómo se realiza el traspaso entre turnos o equipos?
- ¿Cómo deben manejarse ediciones concurrentes y discrepancias clínicas?

### Datos, seguridad y operación

- La prohibición confirmada aplica al diseño; ¿se espera que el MVP operativo use datos reales? Si es así, deben definirse privacidad, consentimiento o base de tratamiento, seguridad, auditoría y gobernanza antes de probarlo clínicamente.
- Sin integración hospitalaria, ¿qué datos se ingresan manualmente y cuáles se omiten para evitar duplicación y errores de transcripción?
- ¿WardOS será una ayuda personal no oficial, una herramienta institucional o parte del registro clínico?
- ¿Qué ocurre si WardOS no está disponible y cuál será la fuente clínica oficial durante el MVP?
- Aunque el piloto será web y debe ser cómodo en celular, falta decidir alojamiento, conectividad, instalación como PWA o desarrollo móvil nativo posterior.

### Apoyo a decisiones clínicas

- Se confirmó la intención de mantener separado el plan del equipo de las propuestas de WardOS basadas en guías. Véase [[Propuestas de manejo clínico]].
- ¿Qué patologías, decisiones y categorías de manejo se incluirán primero?
- ¿Qué fuentes se aceptan, quién valida su vigencia y cómo se resuelven recomendaciones contradictorias?
- ¿Qué datos mínimos y advertencias de incertidumbre exige cada tipo de propuesta?
- La primera biblioteca de propuestas clínicas se priorizará para adultos hospitalizados en Cirugía; el alcance patológico se define en [[MVP Adulto - Servicio de Cirugía]].

### Validación y éxito

- ¿Cuál es la línea basal de pendientes olvidados y tiempo de preparación de visita?
- ¿Qué resultado demostrará valor sin usar eventos adversos poco frecuentes como métrica temprana?
- ¿En qué contexto y con qué usuarios se validará primero el flujo transversal?

## Criterios propuestos para cerrar la Fase 1

- Entrevistas o sesiones de observación con representantes de ambos grupos iniciales.
- Mapa comparativo del flujo de visita en al menos Medicina Interna y Cirugía.
- Definición acordada de pendiente, cambio, responsable, autoría y cierre.
- Alcance del MVP priorizado y exclusiones explícitas.
- Métricas de valor y seguridad con una línea basal medible.
- Decisión documentada sobre uso de datos y contexto operativo antes de cualquier prueba con información clínica real.

## Relación con notas existentes

- [[Vision]], [[Mission]] y [[Product Philosophy]] desarrollan la orientación del producto.
- [[WardOS Constitution]] fija límites no negociables.
- [[Patient]], [[Clinical Problem]] y [[Clinical Encounter]] son modelos preliminares; aún no constituyen decisiones cerradas de Fase 1.
- [[Patient Workspace]], [[Physical Examination]] y [[Laboratory Panel]] son propuestas de UI-UX de fases posteriores y requieren validación de flujo y alcance.
- [[ADR-001]] registra el alcance fundacional confirmado.
- [[Especificación funcional construible del MVP]] convierte los fundamentos en una línea base implementable sin cerrar las preguntas abiertas de esta fase.
- [[Modelo de datos y estados del MVP]] y [[Plan de implementación técnica del MVP]] desarrollan el modelo y la secuencia de construcción propuestos.

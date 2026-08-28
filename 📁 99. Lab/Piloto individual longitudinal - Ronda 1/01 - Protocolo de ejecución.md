# Protocolo de ejecución — Piloto individual longitudinal Ronda 1

**Versión:** 1.1  
**Fecha:** 11-08-2026  
**Estado:** En ejecución; protocolo ajustado para reanudación en WardOS 0.9.0

## 1. Objetivo

Observar si un médico puede ingresar, evolucionar, priorizar y preparar la visita de varios pacientes ficticios con WardOS sin perder pendientes ni reconstruir información dispersa. El piloto detecta problemas de producto; no demuestra eficacia clínica ni permite generalizar a otros usuarios.

## 2. Participante y roles

- **Usuario:** Jorge, fundador y único participante.
- **Observador:** Jorge después de terminar cada evento cronometrado. Durante el evento no consulta la pauta de control.
- **Sistema:** WardOS web, versión registrada al inicio.
- **Fuente clínica simulada:** tarjetas diarias de este paquete.

## 3. Materiales

- WardOS en política `synthetic-only`.
- Cronómetro externo.
- Una copia en blanco de [[05 - Instrumento de observación]] por evento.
- Tarjeta basal y tarjeta diaria correspondiente.
- [[03 - Pauta de control de escenarios]], cerrada durante la medición.
- [[04 - Matriz de cobertura funcional]].

## 4. Fecha Cero y tiempo simulado

Antes de iniciar, Jorge define una fecha ficticia **F0** que sirve únicamente para satisfacer los campos de fecha de WardOS. Las tarjetas usan `F0`, `F0+1`, etc. La fecha real de ejecución se registra aparte en el instrumento.

- No es necesario ejecutar cinco días clínicos durante cinco días reales.
- No se cambia una tarjeta después de comenzar la ronda; cualquier cambio se registra como desviación.
- Si WardOS cambia de versión, se revisa la matriz antes de continuar.

## 5. Práctica previa no medida

Sin crear un cuarto paciente, practicar una vez:

1. iniciar y detener el cronómetro;
2. abrir y cerrar Evolucionar;
3. abrir y cerrar Modo visita;
4. completar un instrumento en blanco.

Esta práctica no se incorpora a las métricas.

## 6. Orden de cada jornada simulada

1. Abrir el censo y revelar las tarjetas de los casos activos.
2. Cronometrar la **priorización de ronda** cuando haya dos o más casos.
3. Ingresar pacientes nuevos si corresponde.
4. Evolucionar cada paciente en el orden escogido por Jorge.
5. Revisar y corregir el SOAP inmediatamente después de cada encuentro.
6. Ingresar o revisar laboratorios, imágenes, dispositivos, objetivos y pendientes indicados por la información del día.
7. Abrir Modo visita y preparar la presentación.
8. Detener el cronómetro antes de consultar la pauta de control.
9. Completar el instrumento y luego comparar con la pauta.
10. Actualizar la matriz con `Cumple`, `Parcial`, `No cumple` o `No evaluable`.

## 7. Definiciones operacionales

### 7.1 Creación mínima del paciente

- **Inicio:** al abrir la acción de crear paciente.
- **Final:** cuando el paciente aparece en el censo y se abre la ficha de ingreso vacía.
- **No incluye:** completar la anamnesis y el ingreso clínico.

### 7.2 Ingreso basal completo

- **Inicio:** al comenzar a transcribir la ficha basal.
- **Final:** cuando queda guardada toda la información basal disponible y los faltantes continúan como `Sin registrar`.

### 7.3 Evolución diaria

- **Inicio:** al abrir Evolucionar con la tarjeta del día ya disponible.
- **Final:** al confirmar el encuentro y aparecer el SOAP automático.
- El encuentro debe nacer vacío; queda prohibido reemplazar datos actuales por “igual que ayer”.

### 7.4 Revisión del SOAP

- **Inicio:** cuando aparece el SOAP automático.
- **Final:** cuando S, O, A y P fueron revisados, editados y guardados como texto apto para copiar como base.
- Copiar no significa registrar en la ficha hospitalaria.

### 7.5 Preparación de visita

- **Inicio:** al abrir el paciente con intención de preparar su presentación.
- **Final:** cuando Jorge declara que puede presentarlo y responder la lista de verificación de [[05 - Instrumento de observación]].

### 7.6 Priorización de la ronda

- **Inicio:** al observar por primera vez el censo del día con todas las tarjetas reveladas.
- **Final:** al asignar prioridad Alta, Media o Baja a los casos activos y declarar terminado el orden de visita.
- No se exige justificación: el evento mide descubribilidad y rapidez del control personal, no una explicación clínica formal.

### 7.7 Interrupciones

Pausar el cronómetro cuando sea posible. Registrar duración y motivo. No atribuir a WardOS el tiempo de una interrupción externa.

## 8. Separación de información

- Las tarjetas contienen solo lo disponible en ese momento.
- La pauta de control contiene futuro, expectativas y omisiones buscadas.
- La pauta se abre después del evento cronometrado.
- Si se consultó antes, marcar el evento como **contaminado**; conservarlo, pero excluirlo del resumen principal de tiempos.

## 9. Desviaciones

Jorge puede desviarse del guion por decisión clínica o de uso. Debe registrar qué cambió, cuándo, motivo, si conocía información futura y si la desviación impide comparar con la pauta. Una desviación no es automáticamente un error.

### 9.1 Cambio de versión durante la ronda

- Los eventos completados en una versión anterior conservan su resultado histórico y no se reinterpretan después de una corrección.
- Las funciones que bloquearon la ronda se revalidan de forma dirigida antes de continuar.
- Los tiempos de revalidación se informan por separado y no se combinan directamente con los tiempos de primera exposición.
- Un encuentro parcialmente expuesto antes del cambio puede completarse, pero se marca como `continuación posterior a cambio de versión` y se excluye de análisis de descubrimiento inicial.
- No se repite una tarjeta futura ni se reinicia el caso en silencio.

## 10. Dispositivos

- Elegir un dispositivo principal para los tiempos comparables.
- Si se usa celular, registrar tamaño aproximado de pantalla y navegador.
- No combinar tiempos de escritorio y celular en una misma mediana.
- Una prueba móvil breve puede considerarse exploratoria aunque el recorrido principal sea de escritorio.

## 11. Sugerencias de evidencia

La biblioteca no es el objeto de este piloto. Si aparece una sugerencia:

- comprobar solo que esté separada del plan humano;
- no evaluar su corrección terapéutica;
- no convertirla en tarea u orden;
- registrar cualquier confusión de autoría o autoridad como hallazgo P1.

## 12. Cierre de cada jornada

- Confirmar que los pendientes que continúan abiertos siguen visibles.
- No cerrar una tarea solo para “limpiar” la interfaz.
- Registrar pacientes activos y el próximo evento simulado.
- No anticipar tarjetas del día siguiente.

## 13. Cierre de la ronda

1. Consolidar once encuentros o documentar interrupción.
2. Completar [[08 - Entrevista final de usabilidad]].
3. Calcular [[07 - Métricas y criterios preliminares]].
4. Convertir hallazgos usando [[09 - Registro de hallazgos y backlog]].
5. Distinguir hechos, comentarios e interpretaciones.
6. No implementar correcciones dentro de la misma sesión de medición.

## 14. Limitaciones predefinidas

- Un solo usuario.
- Casos preparados de antemano.
- Datos sintéticos.
- Memoria del fundador sobre el producto.
- Ausencia de presión, interrupciones y coordinación real de una sala.
- No mide desenlaces clínicos, seguridad real ni adopción institucional.

# Ruta hacia una aplicación utilizable

**Versión:** 1.2 · **Fecha:** 09-08-2026 · **Avance global estimado:** 25,5%

La línea base funcional propuesta, todavía pendiente de validación con usuarios, se mantiene en [[Especificación funcional construible del MVP]]. El modelo implementable y la secuencia de entregas se mantienen en [[Modelo de datos y estados del MVP]] y [[Plan de implementación técnica del MVP]]. [[I0 - Cimientos del piloto web individual]] aporta la primera base ejecutable, pero no constituye todavía una aplicación clínica utilizable ni autorización para datos reales.

## Cálculo ponderado

| Área | Peso | Avance del área | Aporte global |
|---|---:|---:|---:|
| Fundamentos y alcance del producto | 10% | 90% | 9,0% |
| Biblioteca clínica auditada | 25% | 20% | 5,0% |
| Modelo de datos y arquitectura | 10% | 60% | 6,0% |
| UX y prototipos validados | 10% | 25% | 2,5% |
| Implementación de software | 20% | 10% | 2,0% |
| Privacidad, seguridad y gobernanza | 10% | 5% | 0,5% |
| Validación clínica y técnica | 10% | 5% | 0,5% |
| Despliegue, soporte y operación | 5% | 0% | 0% |
| **Total** | **100%** |  | **25,5%** |

La taxonomía clínica no equivale a contenido aprobado. La auditoría estructural se documenta en [[Auditoría clínica del módulo quirúrgico]].

El aumento refleja una línea base funcional, arquitectura más completa y un I0 ejecutable con pruebas automáticas. La validación visual, clínica, de usabilidad, el despliegue y la mayor parte del producto continúan pendientes.

## Trabajo pendiente

### 1. Producto clínico

- Auditar y expandir las 43 fichas existentes.
- Separar tumores hepáticos en hepatocarcinoma, metástasis, colangiocarcinoma intrahepático y otros relevantes.
- Crear matrices de recomendaciones GRADE y algoritmos verificables.
- Diseñar biblioteca de contraindicación, interacción, función renal/hepática y datos críticos ausentes.
- Aprobar fichas por comité y definir calendario de actualización.

### 2. Flujo y UX

- Mapear ingreso, visita, evolución, pabellón, alta y turnos con usuarios reales.
- Prototipar lista de pacientes, resumen de cinco bloques, línea de tiempo, pendientes, plan humano y sugerencias.
- Probar carga cognitiva y tiempo de preparación de visita con casos sintéticos.
- Diseñar papel de la interconsulta como tarea pendiente y respuesta transcrita.

### 3. Modelo de datos

- Identidad, episodio, problema, encounter, procedimiento, laboratorio, imagen, medicamento, dispositivo, tarea, objetivo, recomendación y auditoría.
- Versionado, procedencia, autoría, fecha/hora y estados.
- Terminologías: CIE-10, SNOMED CT, LOINC, ATC/RxNorm o equivalentes disponibles en Chile.
- Reglas para curvas, unidades, valores de referencia y correcciones.

### 4. Arquitectura e implementación

- Elegir plataforma web/móvil, backend, base de datos y alojamiento.
- Autenticación, roles, sesiones, respaldo, observabilidad y funcionamiento degradado.
- Motor de reglas/recomendaciones separado de la historia clínica.
- Editor/versionador de contenido clínico para el comité.
- Importación manual segura durante el MVP independiente del sistema hospitalario.

### 5. Seguridad, privacidad y regulación

- Evaluación jurídica chilena de datos sensibles, consentimiento/base legal, retención y responsabilidades.
- Minimización, cifrado, control de acceso, logs inmutables y respuesta a incidentes.
- Análisis de si las funciones constituyen software como dispositivo médico y obligaciones del ISP/autoridad aplicable.
- Gestión de riesgo según ISO 14971 como referencia; ciclo de software IEC 62304 si corresponde; seguridad OWASP y threat modeling.
- Política de IA: trazabilidad, abstención, datos ausentes, sesgo, alucinación, monitorización y retiro.

### 6. Verificación y validación

- Pruebas unitarias, integración, seguridad, rendimiento y recuperación.
- Casos clínicos sintéticos normales, límites, contradictorios y adversariales.
- Concordancia con especialistas y medición de errores de omisión/comisión.
- Estudio de usabilidad, simulación silenciosa y piloto controlado antes de decisiones reales.
- Vigilancia posterior, reporte de incidentes y actualización.

### 7. Operación

- Responsable clínico, técnico y de seguridad.
- Mesa de ayuda, capacitación, manual, acuerdos con centros y plan de continuidad.
- Métricas: pendientes olvidados, tiempo de visita, discrepancias, aceptación de sugerencias, eventos de seguridad y desactualización.

## Condición mínima para un piloto

- Un servicio y conjunto limitado de patologías aprobadas.
- Flujo de pendientes/visita funcionando sin recomendaciones autónomas.
- Datos ficticios y luego entorno de simulación; ningún dato real hasta completar privacidad y seguridad.
- Recomendaciones en modo silencioso primero.
- Control de acceso, rollback, registro completo y protocolo de incidentes.

Para el primer piloto **simulado**, [[Plan de implementación técnica del MVP]] propone completar los incrementos I0 a I6 con casos exclusivamente ficticios. La autorización de datos reales constituye una puerta posterior e independiente.

## Insumos necesarios del fundador

1. Acceso a internos, médicos generales y especialistas para entrevistas y revisión.
2. Identificación de uno o dos hospitales objetivo, sin entregar datos de pacientes.
3. Flujos y formularios en blanco: evolución, visita, interconsulta, pabellón y alta.
4. Casos ficticios urgentes y electivos para ejecutar los guiones del piloto individual.
5. Decisión sobre alojamiento web, conectividad y presupuesto/recursos técnicos.
6. Asesoría jurídica y de seguridad antes de almacenar datos reales.
7. Comité clínico inicial, declaración de conflictos y mecanismo de aprobación.
8. Definición de métricas de éxito y riesgo intolerable.

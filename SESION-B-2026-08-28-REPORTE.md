# WardOS — Reporte de cierre de Sesión B

**Fecha:** 2026-08-28  
**Versión de trabajo:** v0.9.0  
**Alcance:** bloque perioperatorio para cirugía adulta hospitalizada  
**Datos utilizados:** exclusivamente ficticios y no identificables

## 1. Campos, criterio e implementación cerrada

### 1.1 Decisión de arquitectura

El perioperatorio quedó implementado como un **módulo independiente dentro de la ficha del paciente**, con acceso principal propio entre Evolucionar y Visita. No se incorporó como parte fija del ingreso ni como formulario interno de cada evolución porque una hospitalización puede tener cero, una o varias operaciones y cada proceso necesita conservar su propia historia antes, durante y después del procedimiento.

Cada proceso dispone de:

- guardado progresivo;
- versión optimista para impedir sobrescrituras silenciosas;
- historial completo de instantáneas;
- auditoría de creación y actualización;
- aislamiento por equipo y episodio;
- estados y transiciones explícitos;
- integración de solo lectura en Modo visita;
- incorporación trazable al SOAP sin generar recomendaciones.

### 1.2 Criterio clínico para seleccionar campos

Se incluyó un campo cuando permite identificar el procedimiento, situar su fase, mostrar un bloqueo o próximo hito, conservar continuidad operatoria/posoperatoria o registrar un elemento recurrente de seguridad sin afirmar que WardOS lo verificó.

El criterio se contrastó con la Lista de Verificación de Seguridad Quirúrgica de la OMS, la norma chilena de lista de chequeo de MINSAL y las recomendaciones de cuidado perioperatorio y evaluación de riesgo de NICE. WardOS no replica la lista institucional, no elige una escala de riesgo por el usuario y no determina aptitud quirúrgica.

### 1.3 Campos esenciales siempre visibles

- estado perioperatorio;
- procedimiento planificado o realizado;
- indicación escrita por el profesional;
- urgencia, incluida la opción explícita “sin registrar”;
- sitio o lateralidad;
- fecha programada;
- fecha realizada y día posoperatorio calculado cuando corresponde;
- bloqueos o pendientes para avanzar;
- próximo hito.

El único contenido obligatorio para crear un proceso es el procedimiento planificado. Urgencia, fechas, consentimiento, evaluación anestésica y preparación no reciben valores clínicos por defecto.

### 1.4 Preparación, operación y continuidad

Las secciones desplegables permiten registrar evaluación anestésica informada, consentimiento informado por el profesional, estado informado de lista institucional, ayuno, manejo antitrombótico, profilaxis antimicrobiana, prevención de TEV, preparación sanguínea, herramienta/resultado de riesgo y riesgos críticos.

El bloque operatorio permite registrar procedimiento realizado, inicio y término, hallazgos, eventos o complicaciones informadas, pérdida sanguínea estimada, muestras, drenajes, destino e indicaciones posoperatorias humanas.

Para pasar a **Realizada** se exige procedimiento realizado y fecha/hora de inicio. Para pasar a **Cancelada** se exige motivo. Son validaciones de integridad del registro, no criterios de autorización clínica.

### 1.5 Integración y pruebas que la respaldan

- La migración `016_perioperative_module.sql` y su reversa crean un esquema vacío, versionado y con capacidades separadas de lectura/escritura.
- El dominio admite varias operaciones por hospitalización, rechaza transiciones inválidas y conflictos de versión y evita herencia entre pacientes/equipos.
- La API GET/POST/PATCH/historial exige sesión, capacidad y protección CSRF.
- Modo visita muestra procedimiento, fase, fecha, día posoperatorio, bloqueos y próximo hito.
- El SOAP incorpora solo datos y planes explícitamente registrados, con referencia a `PerioperativeRecord` y versión de fuente.
- Un SOAP todavía no editado se actualiza al cambiar el perioperatorio; después de una edición humana, WardOS no lo sobrescribe.
- La interfaz se comprobó con creación, transición Planificada → Preparada → Realizada, historial v1–v3 y visualización en visita.

## 2. Qué quedó a medias y estado exacto

No quedó código funcional a medio implementar dentro del alcance de la Sesión B.

Queda una mejora de infraestructura, no un defecto funcional conocido: las reglas del cliente están cubiertas por pruebas estáticas y el recorrido de dominio/API por pruebas automáticas, pero el repositorio aún no contiene un ejecutor persistente de navegador que repita los clics. En esta sesión el recorrido completo se comprobó en el navegador real, tanto en escritorio como en un viewport de 390 × 844 px, sin errores de consola ni desbordamiento horizontal.

El bloque no genera tareas automáticas a partir de bloqueos. Esta ausencia es deliberada: se preservó el límite de Sesión B y la regla de que WardOS no convierta texto clínico en acciones sin una decisión explícita del profesional.

## 3. Decisiones tomadas

### Decisiones confirmadas por implementación y pruebas

1. El perioperatorio es un módulo longitudinal independiente dentro de la ficha.
2. Una hospitalización admite múltiples procedimientos, cada uno con versión e historial propios.
3. “Informado como completado” es un estado descriptivo; no equivale a firma, aprobación, verificación ni autorización.
4. El resumen esencial permanece visible y los detalles de preparación/operación son desplegables.
5. Los estados son Planificada, Preparada según registro, Postergada, Realizada, Cancelada y Seguimiento cerrado.
6. Las fichas canceladas o cerradas tienen estado terminal, pero sus textos pueden corregirse creando una nueva versión.
7. Los planes perioperatorios del SOAP provienen exclusivamente del profesional y permanecen separados de futuras sugerencias de evidencia.

### Propuestas, no decisiones cerradas

- Incorporar en una sesión futura un ejecutor E2E persistente de navegador para que la validación visual se repita automáticamente.
- Hacer una aceptación humana breve con uno o dos casos ficticios antes de iniciar el siguiente módulo de producto.

### Preguntas abiertas conservadas

- Qué adaptación por centro se necesitará para nomenclaturas, formularios anestésicos y listas institucionales. No se cerró porque depende de cada hospital.
- Si los bloqueos perioperatorios deben poder convertirse manualmente en pendientes con una acción explícita. No se automatizó ni se asumió.
- Qué sesión debe seguir: refinamiento de tratamiento hospitalario o impresión de ronda. Ambas permanecen separadas y fuera de este alcance.

## 4. Bloqueos encontrados

No se encontró ningún bloqueo técnico o clínico que exigiera salir del alcance de la Sesión B.

No fue necesario modificar tratamiento hospitalario avanzado, conciliación, impresión de ronda, colaboración multiusuario, biblioteca de evidencia, app móvil nativa ni preparación para datos reales. La adaptación institucional sigue siendo responsabilidad de cada centro y no bloquea el piloto ficticio individual.

## 5. Estado de pruebas

- Línea base heredada de Sesión A: **114 aprobadas, 0 fallidas**.
- Pruebas agregadas en Sesión B: **7**.
  - 3 de dominio perioperatorio;
  - 1 de migración y reversa;
  - 1 de flujo HTTP y permisos;
  - 1 de integración SOAP/Modo visita y trazabilidad;
  - 1 de interfaz, divulgación progresiva y límites no autorizantes.
- Compuerta final: **121 aprobadas, 0 fallidas, 0 omitidas**.
- Duración final: **64,059 segundos**.
- Sintaxis de `public/app.js`: **válida**.
- `git diff --check`: **sin errores de contenido**; solo advertencias esperadas de normalización LF/CRLF en Windows.
- Migraciones totales: **16**, incluida la reversa probada de la nueva migración.
- Navegador real: creación, dos actualizaciones, transición a realizada, historial, Modo visita, pantalla pequeña y consola sin errores.

Commits funcionales de la sesión:

- `d0de421 feat: add versioned perioperative domain`
- `f62daff feat: expose scoped perioperative API`
- `1facbea feat: integrate perioperative workflow into patient workspace`

## 6. Siguiente paso recomendado

1. Realizar una aceptación humana corta con un caso electivo y uno urgente, midiendo comprensión y tiempo, sin repetir toda la auditoría técnica.
2. Si la aceptación es favorable, elegir **una** sesión siguiente: tratamiento hospitalario avanzado o impresión de ronda. No mezclar ambos bloques.
3. Como mejora transversal posterior, incorporar automatización E2E persistente del navegador.

La recomendación inmediata es la aceptación corta del perioperatorio. El bloque está funcionalmente cerrado, versionado, integrado y sin fallos conocidos dentro de su alcance.

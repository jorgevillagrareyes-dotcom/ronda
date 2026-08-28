# Ingreso clínico y correcciones de Ronda 1

**Versión:** 0.9.0  
**Fecha:** 2026-08-11  
**Estado:** implementado y verificado en simulación  
**Política:** solo pacientes ficticios y no identificables

## 1. Objetivo

Resolver tres fricciones observadas en la primera ronda humana sin desviar WardOS de su propósito principal de gestión:

1. disponer de una anamnesis de ingreso completa y estable por hospitalización;
2. registrar imágenes o procedimientos sin pérdida accidental y poder corregirlos;
3. decidir rápidamente a quién evaluar primero al iniciar la ronda.

El ingreso no es una evolución diaria ni una ficha oficial. WardOS no completa hallazgos, no diagnostica y no convierte una ausencia en normalidad.

## 2. Decisiones confirmadas

### 2.1 Pertenencia y ciclo de vida

- Nombre/alias, edad ficticia e identificador pertenecen al paciente.
- Causa de hospitalización, anamnesis, antecedentes relevantes para esa hospitalización, contexto basal, examen y estabilidad inicial pertenecen al episodio hospitalario.
- El ingreso permanece visible durante toda la hospitalización, se puede completar progresivamente y conserva una nueva versión por cada guardado.
- La evolución diaria vive en encuentros separados. Confirmar o corregir un encuentro no modifica el ingreso.
- Un episodio nuevo siempre comienza vacío. No se importan antecedentes desde otro paciente ni desde una hospitalización anterior.

### 2.2 Presentación en la interfaz

La acción primaria `Ingreso clínico` abre cuatro grupos desplegables:

1. **Identificación y enfermedad actual:** alias, edad, fecha de ingreso, ubicación, vía urgente/electiva, causa, anamnesis y manejo prehospitalario.
2. **Antecedentes y tratamientos:** médicos, quirúrgicos, alergias con reacción, medicamentos habituales, terapia antitrombótica y última dosis, tabaco, alcohol, otras sustancias, gineco-obstétricos, última menstruación, familiares e inmunizaciones relevantes.
3. **Contexto basal:** vivienda, funcionalidad previa y red de apoyo.
4. **Estado al ingreso:** temperatura, frecuencia cardiaca, presión arterial, frecuencia respiratoria, saturación, soporte de oxígeno, examen físico y estado hemodinámico, respiratorio y neurológico.

Los grupos reducen carga visual; la amplitud clínica no se resuelve ocultando datos ni forzando todos los campos a la vez. Los vacíos se muestran como `Sin registrar`.

### 2.3 Modo visita e historial

- Modo visita incorpora una lectura del ingreso estable antes de la trayectoria diaria.
- El historial del episodio conserva la instantánea del perfil de ingreso de cada versión.
- Una sección compuesta solo cuenta como registrada cuando existe al menos un dato real en ella.

## 3. Estudios de imagen y procedimientos al lado de la cama

### 3.1 Captura mínima

El formulario solicita únicamente:

- tipo de estudio o procedimiento;
- fecha, si se conoce;
- estado: pendiente, realizado o resultado disponible;
- resultado o hallazgo en texto libre;
- indicador explícito de hallazgo relevante.

No obliga a unidad, rango de referencia ni hora. No inventa fecha si el usuario no la registra.

### 3.2 Prevención de pérdida

- El borrador se guarda en el servidor mientras el usuario escribe.
- Cerrar con el botón, Escape o el fondo intenta persistir el contenido antes de ocultar el formulario.
- Reabrir recupera el borrador del mismo usuario y episodio.
- Enter dentro de un campo no confirma ni cierra accidentalmente; el texto multilínea conserva su comportamiento normal.
- `Registrar estudio` es la única confirmación explícita y elimina el borrador solo después de crear el registro.

### 3.3 Corrección e historia

- Un registro confirmado puede editar tipo, fecha, estado, hallazgo y relevancia.
- Corregir crea una versión nueva; la versión previa permanece en el historial.
- La interfaz muestra la versión vigente de forma compacta y permite desplegar las anteriores.
- No existe un botón adicional de `marcar revisado`: registrar ya expresa la revisión humana necesaria para este piloto.

## 4. Prioridad de ronda

- Niveles: **Alta**, **Media** y **Baja**.
- `Sin priorizar` representa ausencia de decisión, no un cuarto nivel clínico.
- Se cambia con un toque desde la tarjeta del censo o desde la franja superior del paciente.
- No se solicita motivo ni confirmación adicional.
- El censo se puede ordenar Alta → Media → Baja → Sin priorizar.
- Color y texto aparecen juntos: rojo hospitalario para Alta, azul para Media y gris para Baja; el significado no depende solo del color.
- Cada cambio conserva usuario, episodio, nivel y momento en la auditoría.

Esta prioridad expresa el orden personal de preparación/visita. No es un score de deterioro y no oculta tareas críticas u otras señales clínicas.

## 5. Modelo técnico reproducible

- `011_complete_admission_history.sql` amplía `hospital_episodes`; su reversión reconstruye el esquema previo y conserva las columnas antiguas.
- `012_imaging_capture_safety.sql` agrega estado/relevancia a `imaging_records` y crea `imaging_capture_drafts` por episodio y usuario.
- `013_round_priority_three_levels.sql` normaliza niveles anteriores a Alta/Media/Baja y mantiene la ausencia como `UNSET`.
- Las tres migraciones se prueban al aplicar, revertir y reaplicar sobre bases sintéticas temporales con integridad SQLite `ok`.
- Toda escritura usa versión esperada, alcance por equipo y auditoría transaccional.

## 6. Criterios de aceptación verificados

- Paciente nuevo con ingreso completamente vacío.
- Guardado progresivo y lectura posterior sin pérdida.
- Ingreso visible en visita y en historial, sin copiarlo a la evolución del día.
- Segundo episodio sin herencia de campos del primero.
- Borrador de imagen recuperado tras cerrar y reabrir.
- Registro y corrección de un resultado con ambas versiones disponibles.
- Prioridad modificada en un toque desde censo y paciente, sin justificación.
- Orden de censo coherente con los tres niveles.
- Navegación funcional en escritorio y 390 px, sin errores de consola.
- Regresión completa: 95 pruebas aprobadas.

## 7. Propuestas para el siguiente piloto

- Medir tiempo de completar el ingreso inicial y porcentaje de campos que el usuario deja explícitamente pendientes.
- Registrar cuántos borradores de estudio se recuperan y cuántas correcciones se realizan.
- Observar si los cuatro grupos son suficientes o si Cirugía necesita un bloque perioperatorio independiente y opcional.
- Evaluar un catálogo configurable de procedimientos solo después de observar vocabulario real en casos ficticios.
- Considerar importación explícita y reconciliada de antecedentes en hospitalizaciones futuras; nunca herencia automática.

## 8. Preguntas abiertas

- ¿Qué conjunto mínimo permite declarar un ingreso suficientemente completo sin bloquear el trabajo?
- ¿La prioridad seguirá siendo personal o tendrá además una capa compartida cuando se active colaboración?
- ¿Imágenes y procedimientos requieren entidades distintas cuando sus flujos se vuelvan más complejos?
- ¿La fecha de un procedimiento debe sugerir el día actual como conveniencia configurable o permanecer vacía por seguridad?
- ¿Qué estructura perioperatoria necesita Cirugía además del examen físico dirigido?

Estas preguntas no bloquean el piloto individual. Deben resolverse con observación de uso y no mediante supuestos clínicos.

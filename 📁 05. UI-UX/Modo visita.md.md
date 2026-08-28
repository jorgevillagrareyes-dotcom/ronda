# Modo visita

**Versión:** 1.2 · **Estado:** Visita clínica viva implementada en diseño adaptativo 0.9.0

## Objetivo

Guiar una visita rápida y completa sin convertirla en un formulario rígido.

## Salida vigente

WardOS ofrece una única **Visita clínica** viva derivada de datos confirmados. No existe un botón para generar ni una presentación paralela redundante. Incluye cuatro bloques:

1. identificación, edad, días hospitalizado y días de antimicrobiano;
2. historia y contexto de ingreso, antecedentes, motivo y trayectoria;
3. estado actual, examen, signos vitales, tratamiento actual, laboratorio, curvas plegables e imágenes;
4. pendientes, objetivos, interconsultas, plan y sugerencias separadas.

Lo no registrado se omite cuando es accesorio y se señala en un resumen compacto cuando es esencial para la visita. La vista no propone conductas nuevas ni reemplaza la evaluación del médico.

## Pantalla

### Organización adaptativa

- En computador, el censo permanece a la izquierda y la ficha del paciente a la derecha.
- En teléfono, la ficha ocupa la pantalla completa.
- Ingreso clínico, Evolucionar y Visita son las tres acciones principales persistentes.
- La ficha activa se identifica visualmente sin abrir una ventana superpuesta en computador.

### Panel complementario

- plan escrito por el profesional;
- sugerencias WardOS colapsadas y claramente etiquetadas;
- evidencia solo al abrirla, para no competir con la gestión.
- bloque perioperatorio visible solo cuando el usuario lo activa para ese paciente.

## Secuencia

1. Reconocer cambios.
2. Evaluar cada problema/objetivo.
3. Revisar tareas abiertas.
4. Actualizar plan.
5. Crear/asignar tareas.
6. Registrar la evolución diaria con autor y hora.
7. Resolver discrepancias.
8. Confirmar que no quedan críticos sin responsable.

## Criterios de aceptación

- Preparar un paciente habitual en menos de tres minutos después de familiarización.
- Identificar toda tarea crítica sin desplazamiento extenso.
- Crear una tarea completa en menos de 20 segundos.
- Reconocer qué cambió y quién lo cambió.
- Distinguir sin ambigüedad plan, información transcrita y sugerencia.

## Incorporación confirmada 0.9.0

- La presentación completa abre con la ficha de ingreso estable del episodio: anamnesis, manejo previo, antecedentes, contexto basal, signos vitales/examen y estabilidad inicial.
- La trayectoria y el estado de hoy continúan derivados de encuentros diarios confirmados/corregidos; no sobrescriben el ingreso.
- La ausencia se mantiene explícita y las secciones compuestas vacías no se muestran como registradas.
- Estudios y procedimientos muestran estado, resultado vigente y relevancia explícita; sus versiones anteriores permanecen en el historial, no mezcladas con el resumen actual.
- El tratamiento habitual del ingreso, el tratamiento hospitalario actual, los antimicrobianos, el plan y las sugerencias son fuentes diferentes y se muestran sin inferencias entre ellas.
- El tratamiento hospitalario actual se registra de forma explícita y versionada; la vista sólo muestra registros activos.

**Propuesta:** medir durante el piloto si los cuatro bloques requieren mayor compactación después de familiarización, sin volver a crear dos presentaciones redundantes.

**Pregunta abierta:** definir con observación qué campos del ingreso deben aparecer siempre y cuáles pueden permanecer plegados durante la visita.

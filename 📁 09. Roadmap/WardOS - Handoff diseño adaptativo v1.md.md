# WardOS — Handoff de diseño adaptativo v1

Fecha de corte: 27 de agosto de 2026.  
Objetivo: entregar a diseño, desarrollo o una IA una especificación reproducible del Censo y la Ficha del paciente para teléfono y computador.

## Resultado disponible

- Design Lab local gratuito y sin dependencias: `http://127.0.0.1:8044`.
- Código del laboratorio: `📁 99. Lab/WardOS Design Lab/`.
- Archivo Figma creado: https://www.figma.com/design/vszsekQq2MMgafZC0lkKTO
- Cuatro colecciones creadas: `Primitives`, `Color · Light`, `Color · Dark` y `Dimensions`.
- Cuarenta colores primitivos registrados en Figma antes de alcanzar el límite del plan Starter.
- Alcance, decisiones, brechas y conflictos documentados en [[WardOS - Diseño adaptativo v1 - Descubrimiento]].
- Sistema visual y componentes especificados en [[WardOS - Sistema de diseño adaptativo v1]].
- Arquitectura de pantallas y criterios de aceptación definidos en [[WardOS - Arquitectura de pantallas adaptativas v1]].
- Previsualización interactiva local creada con Censo y Ficha en computador y teléfono, usando únicamente pacientes sintéticos.
- Ingreso vacío y laboratorio rápido implementados en el laboratorio de diseño.
- Separación de contenido entre pacientes comprobada para evitar arrastre de datos.
- Doce combinaciones semánticas principales auditadas: todas superan contraste 4,5:1.
- Código productivo sin modificar.

## Estrategia principal actualizada

El Design Lab local pasa a ser la fuente principal para diseño interactivo y pruebas. Figma queda como espejo visual opcional. Esta decisión evita límites de uso y permite validar comportamiento real, adaptación, formularios, estados y navegación antes de migrar cambios al producto.

El laboratorio usa HTML, CSS y JavaScript sin paquetes externos. Puede versionarse en GitHub y ejecutarse sin conexión.

## Restricciones encontradas

### Plan Starter de Figma

- Una colección admite un solo modo.
- Light y Dark se implementan temporalmente como colecciones paralelas.
- Se alcanzó el límite de llamadas MCP durante la creación del lote de estados oscuros.
- La llamada rechazada no mutó el archivo.

### Validación en navegador

El Design Lab se sirve de forma explícita en `127.0.0.1:8044`. La respuesta HTTP fue verificada con estado 200 y sus 20 controles automáticos pasaron.

La revisión visual e interactiva fue completada en teléfono 390 × 844 y computador 1440 × 1024. Se comprobó navegación Censo → Ficha → Censo, creación de ficha vacía, ausencia de datos heredados, registro de bilirrubina directa con fecha automática y unidad correcta, y recuperación del caso demostrativo al volver a seleccionarlo.

## Trabajo pendiente en Figma

### Fase 1 — Fundamentos

1. Completar primitivos oscuros de éxito, advertencia y peligro.
2. Crear variables semánticas para Light.
3. Crear variables semánticas equivalentes para Dark.
4. Crear escala de dimensiones.
5. Crear nueve estilos tipográficos.
6. Crear dos estilos de sombra.
7. Auditar ámbitos, sintaxis web y alias.

### Fase 2 — Estructura

1. Portada.
2. Cómo usar.
3. Fundamentos: color, tipografía y espaciado.
4. Separadores de componentes y pantallas.
5. Documentación visual de tokens.

### Fase 3 — Componentes

Orden de construcción:

1. Icono.
2. Button.
3. IconButton.
4. Field y SearchField.
5. PriorityBadge y StatusBadge.
6. AlertBanner.
7. ClinicalTabs.
8. Sidebar y BottomNavigation.
9. PatientRow.
10. PatientHeader.
11. DisclosureSection.
12. VitalRow, LaboratoryRow y TaskRow.

Cada componente requiere variables vinculadas, variantes, propiedades de contenido, documentación, metadatos y captura visual.

### Fase 4 — Pantallas

1. Censo teléfono 390 × 844.
2. Ficha teléfono 390 × 844.
3. Censo y ficha lista-detalle 1440 × 1024.
4. Estado oscuro de las pantallas principales.
5. Prototipo: fila de paciente → ficha; ficha → pestaña Visita; volver al censo.

## Mapa de diseño a implementación

| Diseño | Implementación actual | Acción propuesta |
|---|---|---|
| Sidebar | Navegación superior/lateral existente | Mantener destinos; normalizar a componente reutilizable |
| BottomNavigation | `.mobile-nav` | Conservar cuatro destinos y elevar objetivos a 44 px |
| PatientRow | `.patient-card` | Reducir densidad visual y separar identidad, diagnóstico y pendientes |
| PatientHeader | encabezado de diálogo | Convertir en encabezado persistente del espacio del paciente |
| ClinicalTabs | botones Ingreso/Evolucionar/Visita | Sustituir pila móvil por tres pestañas horizontales |
| AlertBanner | `.global-alerts` y badges | Unificar alergia, crítico y advertencia con icono y texto |
| LaboratoryRow | formulario de laboratorio | Añadir búsqueda, unidad predeterminada junto al valor y fecha de hoy |
| DisclosureSection | secciones extensas actuales | Hacer títulos desplegables y ocultar contenido no registrado |
| Desktop workspace | diálogo del paciente | Migrar a patrón lista-detalle desde 1100 px |

## Secuencia de implementación recomendada

### I. Tokens y componentes base

- Introducir tokens semánticos sin cambiar la lógica funcional.
- Eliminar alias visuales heredados con nombre verde cuando el consumo haya migrado.
- Crear componentes reutilizables antes de modificar pantallas completas.

### II. Censo adaptativo

- Implementar PatientRow y prioridad compacta.
- Conservar orden y filtros actuales.
- Validar 320, 390, 768, 1100 y 1440 px.

### III. Espacio persistente del paciente

- En escritorio, reemplazar el diálogo por panel derecho.
- En teléfono, mantener ruta o pantalla independiente.
- Conservar sesión, borradores y permisos existentes.

### IV. Ingreso, evolución y visita

- Aplicar ClinicalTabs.
- Introducir secciones desplegables.
- Ordenar tratamiento, laboratorios, imágenes y pendientes según la especificación.
- Mantener generación SOAP basada solo en datos confirmados.

### V. Laboratorio y configuración

- Unidades predeterminadas configurables.
- Fecha actual automática y hora opcional.
- Buscar examen por nombre cotidiano.
- Corregir y probar asociación exacta examen–resultado.

## Pruebas mínimas antes de piloto

### Funcionales automatizables

- Crear paciente vacío sin datos inventados.
- Guardar ingreso sin motivo de edición obligatorio.
- Registrar alergia Sí/No/Sin registrar y mostrarla en cabecera.
- Registrar laboratorio con fecha de hoy y unidad predeterminada.
- Buscar bilirrubina directa y conservar su identidad.
- Guardar borrador SOAP y reabrirlo sin pérdida.
- Cambiar entre pacientes sin perder la posición del censo.
- Mostrar solo datos registrados en modo visita.

### Visuales

- Sin solapamientos en 320, 390, 768, 1100 y 1440 px.
- Todos los controles táctiles esenciales de 44 px.
- Texto clínico de al menos 12 px.
- Alergia y prioridad visibles sin desplazamiento inicial.
- Sin columnas vacías ni grandes bloques de metadatos.

### Accesibilidad

- Contraste AA.
- Foco visible.
- Orden de tabulación lógico.
- Nombres accesibles para botones de icono.
- Estados comunicados mediante texto además de color.

## Riesgos

- El cambio de diálogo a lista-detalle puede afectar rutas y estado de selección; debe implementarse con pruebas de regresión.
- Dos colecciones de color en Figma pueden generar duplicación temporal; consolidar al disponer de modos múltiples.
- La densidad clínica puede volver a crecer si cada módulo agrega información sin reglas de prioridad.
- La generación SOAP requiere pruebas de no invención y conservación del texto editado por el usuario.

## Definición de terminado para diseño v1

- Fundamentos completos y auditados en Figma.
- Componentes v1 con estados y variables vinculadas.
- Tres pantallas principales y sus variantes móvil/escritorio.
- Prototipo navegable mínimo.
- Accesibilidad revisada.
- Handoff con correspondencia a código.
- Validación breve con el usuario antes de modificar la aplicación productiva.

## Preguntas abiertas para una sesión posterior

- ¿Actividad permanece en la navegación inferior tras probarla con más usuarios?
- ¿La prioridad necesita historial y justificación o solo valor actual?
- ¿Qué anchura real tienen los computadores del primer hospital piloto?
- ¿El modo oscuro entra en el primer piloto o queda como capacidad preparada?

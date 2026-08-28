# WardOS — Sistema de diseño adaptativo v1

Estado: propuesta aprobada para prototipo; pendiente validación visual final y migración a código productivo.  
Fecha: 27 de agosto de 2026.  
Archivo de trabajo: https://www.figma.com/design/vszsekQq2MMgafZC0lkKTO

## Decisiones confirmadas

- WardOS es una aplicación web adaptativa única, no dos productos separados.
- La gestión del paciente hospitalizado es la función principal; la evidencia y las sugerencias clínicas son complementarias.
- El diseño debe servir primero a médicos e internos en un piloto individual, conservando una arquitectura futura de equipo.
- El sistema no ejecuta acciones clínicas ni reemplaza el juicio del médico.
- Solo se usan pacientes sintéticos no identificables en prototipos y pruebas.
- El computador privilegia densidad controlada y comparación; el teléfono privilegia foco, secuencia y revelado progresivo.
- Los estados críticos nunca dependen solo del color.

## Propuestas aprobadas para v1

- Inter para toda lectura clínica y Libre Baskerville para marca y títulos editoriales. Libre Baskerville sustituye a Georgia dentro de Figma porque Georgia no está disponible.
- Texto clínico mínimo de 12 px; texto editable mínimo de 16 px en teléfono.
- Área interactiva mínima de 44 × 44 px en teléfono y acciones clínicas principales.
- Rojo reservado para urgencia, alergia, error o hallazgo crítico.
- El paciente seleccionado permanece visible en computador mediante una vista lista-detalle.
- En teléfono, Ingreso, Evolucionar y Visita se presentan como tres pestañas horizontales, no como una pila de botones.
- Las secciones clínicas extensas se presentan mediante títulos desplegables; lo no registrado no aparece como contenido clínico.

## Preguntas abiertas

- Definir, después del piloto, si el modo oscuro será visible para todos o una preferencia avanzada.
- Confirmar con usuarios adicionales si “Actividad” merece navegación principal en teléfono o puede quedar dentro de “Más”.
- Validar en terreno el ancho mínimo de la columna de censo en pantallas hospitalarias antiguas.
- Determinar si la prioridad puede recalcularse manualmente durante el día o si debe conservar un historial de cambios.

## Principios de interfaz

### 1. Gestión antes que documentación

La primera lectura debe responder: quién requiere atención, qué está pendiente y qué sigue. La información clínica detallada se mantiene disponible, pero no compite con estos tres elementos.

### 2. Un registro, una consecuencia visible

Registrar un dato basta. No se agrega una segunda acción de “marcar revisado”. El sistema debe reflejar inmediatamente el nuevo estado en resumen, evolución y visita cuando corresponda.

### 3. Ausencia explícita sin ruido

- Si un dato no fue registrado, no se inventa.
- En formularios puede mostrarse “Sin registrar”.
- En resúmenes clínicos se omite, salvo que su ausencia represente un riesgo o un requisito de completitud.

### 4. Prioridad compacta y reconocible

La prioridad combina texto, color y posición. Los valores son Alta, Media y Baja. “Crítica” queda reservada para una futura regla clínica explícita y no se infiere automáticamente.

### 5. Revelado progresivo

La vista inicial contiene lo esencial para la tarea actual. Tendencias, antecedentes extensos, imágenes previas y metadatos se abren bajo demanda.

## Fundamentos visuales

### Colores semánticos

| Uso | Claro | Oscuro | Fuente actual |
|---|---:|---:|---|
| Fondo de aplicación | `#F2F8FC` | `#081522` | `--canvas` |
| Superficie principal | `#FFFFFF` | `#102438` | `--surface` |
| Superficie secundaria | `#E7F1F8` | `#0D1D2D` | `--canvas-strong` |
| Texto principal | `#142033` | `#F2F8FF` | `--ink` |
| Texto secundario | `#5B6F85` | `#A9C0D5` | `--muted` |
| Borde | `#CDDDEA` | `#34516B` | `--line` |
| Acción primaria | `#074D83` | `#0B5F9E` | botón primario |
| Acción/foco | `#0673B5` | `#70C7F4` | `--accent` |
| Éxito | `#18794E` | `#71D6A3` | `--success-700` |
| Advertencia | `#7A4508` | `#FFE2A7` | `--amber-900` |
| Peligro | `#B4232C` | `#FFAAA3` | `--red-700` |

### Reglas de color

- Azul: navegación, foco, selección y acción.
- Verde: evolución favorable o tarea completada; nunca acción primaria.
- Ámbar: atención próxima, dato incompleto relevante o vencimiento cercano.
- Rojo: alergia, urgencia, error, vencimiento crítico o hallazgo clínico crítico.
- Gris azulado: estructura, texto secundario y estados neutrales.

### Espaciado propuesto

| Token | Valor | Uso principal |
|---|---:|---|
| `spacing/0` | 0 | Restablecimiento |
| `spacing/2xs` | 2 | Ajustes ópticos mínimos |
| `spacing/xs` | 4 | Icono y etiqueta compacta |
| `spacing/sm` | 8 | Filas densas, controles agrupados |
| `spacing/md` | 12 | Interior compacto de tarjetas y filas |
| `spacing/lg` | 16 | Interior estándar y separación de bloques |
| `spacing/xl` | 20 | Secciones de escritorio |
| `spacing/2xl` | 24 | Márgenes principales |
| `spacing/3xl` | 32 | Separación de grupos mayores |
| `spacing/4xl` | 40 | Encabezados y documentación |
| `spacing/5xl` | 48 | Separación editorial |
| `spacing/6xl` | 64 | Portadas y demostraciones |

### Radios y tamaños estructurales

| Token | Valor | Uso |
|---|---:|---|
| `radius/sm` | 8 | Insignias y campos compactos |
| `radius/control` | 10 | Botones y campos |
| `radius/md` | 14 | Tarjetas y secciones |
| `radius/lg` | 22 | Diálogos o marcos mayores |
| `radius/full` | 999 | Insignias circulares |
| `size/touch-min` | 44 | Objetivo táctil mínimo |
| `size/sidebar` | 244 | Navegación de escritorio |

### Tipografía propuesta

| Estilo | Familia | Peso | Tamaño / interlínea | Uso |
|---|---|---:|---:|---|
| `Display/Page/Desktop` | Libre Baskerville | Bold | 40 / 48 | Portada o título editorial |
| `Display/Page/Mobile` | Libre Baskerville | Bold | 32 / 40 | Título editorial móvil |
| `Heading/Section` | Inter | Bold | 20 / 28 | Sección principal |
| `Heading/Card` | Inter | Semi Bold | 16 / 24 | Tarjeta o bloque clínico |
| `Body/Large` | Inter | Regular | 16 / 24 | Resumen clínico |
| `Body/Default` | Inter | Regular | 14 / 20 | Lectura estándar |
| `Body/Compact` | Inter | Regular | 13 / 18 | Censo y tablas compactas |
| `Label/Default` | Inter | Semi Bold | 12 / 16 | Etiquetas y estados |
| `Caption` | Inter | Regular | 12 / 16 | Metadatos no esenciales |

No se define texto clínico menor a 12 px.

### Sombras

- `Shadow/Surface`: `0 1px 2px rgba(5,43,79,.05)` + `0 5px 18px rgba(5,43,79,.07)`.
- `Shadow/Overlay`: `0 24px 80px rgba(5,43,79,.22)`.

## Catálogo de componentes v1

### Acciones

#### Button

- Estilos: Primary, Secondary, Ghost, Danger.
- Tamaños: Compacto 36 px solo para puntero; Estándar 44 px; Grande 48 px.
- Estados: Default, Hover, Focus, Pressed, Disabled, Loading.
- Propiedades: etiqueta, icono inicial opcional, ancho completo opcional.
- Regla: una sola acción Primary por grupo visual.

#### IconButton

- Tamaños visibles de icono: 16 o 20 px.
- Objetivo táctil: 44 px.
- Requiere etiqueta accesible y ayuda al pasar el puntero en escritorio.

### Entrada de datos

#### Field

- Tipos: texto, número, fecha, selección y área de texto.
- Estados: vacío, con valor, foco, error, deshabilitado.
- Propiedades: etiqueta, valor, ayuda, error, unidad y obligatoriedad.
- La unidad aparece junto al valor, no junto al nombre del examen.
- Fecha de laboratorio: hoy por defecto; hora solo si el usuario la especifica.

#### SearchField

- Búsqueda directa por paciente, examen o pendiente según el contexto.
- En laboratorio, busca el nombre cotidiano del examen; “analito” no aparece en la interfaz.

### Estado clínico

#### PriorityBadge

- Alta: texto “Alta”, rojo y posición superior.
- Media: texto “Media” y azul.
- Baja: texto “Baja” y gris azulado.
- Nunca se muestra solo un punto de color.

#### AlertBanner

- Tipos: alergia, crítico, advertencia e informativo.
- Contiene icono, título corto y detalle.
- Alergias visibles en encabezado del paciente y modo visita.

#### StatusBadge

- Estados: estable, en mejoría, sin cambio, en deterioro, pendiente y vencido.
- Su texto describe el estado; el color es redundante.

### Navegación

#### Sidebar

- Destinos: Mi censo, Pendientes, Actividad y Configuración.
- Ancho base: 244 px; puede colapsar a iconos solo si el espacio es insuficiente.

#### BottomNavigation

- Cuatro destinos como máximo.
- Cada destino combina icono y texto.
- Altura útil mínima: 64 px.

#### ClinicalTabs

- Ingreso, Evolucionar y Visita.
- Tres columnas iguales y objetivos de 44 px.
- La pestaña activa usa fondo, texto y `aria-selected`; no solo color.

### Paciente y gestión

#### PatientRow

- Código sintético o nombre, edad, día, cama, diagnóstico breve, prioridad y cantidad de pendientes.
- Estado seleccionado con borde, barra lateral y contraste de superficie.
- Altura objetivo en escritorio: 80–92 px; en teléfono: 88–104 px.

#### PatientHeader

- Identidad, edad, cama, día, servicio, prioridad, alergias y alertas críticas.
- Permanece visible o reaparece al inicio de cada tarea clínica.

#### DisclosureSection

- Título visible, recuento opcional y chevron.
- El contenido cerrado no ocupa espacio.
- Secciones críticas pueden iniciar abiertas; las secundarias, cerradas.

#### VitalRow, LaboratoryRow y TaskRow

- Vital: nombre, valor y unidad.
- Laboratorio: examen, valor, unidad, fecha implícita o explícita y tendencia.
- Pendiente: acción, plazo, prioridad y estado.

## Accesibilidad y seguridad de uso

- Contraste objetivo WCAG AA para texto normal y controles.
- Foco visible de 3 px con separación de 2 px.
- Navegación completa por teclado en escritorio.
- Ninguna acción esencial requiere pasar el puntero.
- Los valores no registrados jamás se completan con ejemplos o inferencias.
- Toda sugerencia clínica debe distinguirse del plan escrito por el médico.
- Las alertas críticas combinan icono, texto y color.
- Formularios extensos conservan el borrador y evitan pérdida de datos al cambiar de sección.

### Auditoría preliminar de contraste

Relaciones calculadas con WCAG 2.x. Todas las combinaciones propuestas superan 4,5:1 para texto normal.

| Combinación | Relación |
|---|---:|
| Texto principal claro sobre superficie | 16,35:1 |
| Texto secundario claro sobre superficie | 5,18:1 |
| Texto blanco sobre acción primaria clara | 8,76:1 |
| Peligro claro sobre fondo de peligro | 5,94:1 |
| Éxito claro sobre fondo de éxito | 5,06:1 |
| Advertencia clara sobre fondo de advertencia | 7,34:1 |
| Texto principal oscuro sobre superficie | 14,76:1 |
| Texto secundario oscuro sobre superficie | 8,40:1 |
| Texto blanco sobre acción primaria oscura | 6,68:1 |
| Peligro oscuro sobre alerta crítica | 7,43:1 |
| Éxito oscuro sobre fondo de éxito | 7,76:1 |
| Advertencia oscura sobre fondo de advertencia | 11,84:1 |

La auditoría final debe repetirse sobre los componentes renderizados, incluyendo foco, deshabilitado y texto sobre superficies seleccionadas.

## Restricción temporal de Figma

El plan Starter permite un modo por colección. La implementación actual usa `Color · Light` y `Color · Dark` como colecciones paralelas. Al migrar a un plan con múltiples modos, ambas se consolidan en `Color` sin cambiar la taxonomía semántica.

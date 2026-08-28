# WardOS — Diseño adaptativo v1

## Fase 0 — Descubrimiento y alcance cerrado

Fecha: 27 de agosto de 2026  
Archivo Figma: https://www.figma.com/design/vszsekQq2MMgafZC0lkKTO  
Fuente de verdad clínica y de producto: bóveda local de WardOS.

## Decisiones confirmadas

- WardOS se diseña como una única aplicación web adaptativa para teléfono y computador.
- El computador usa un espacio persistente de lista y detalle: censo a la izquierda y paciente seleccionado a la derecha.
- El teléfono usa pantallas independientes, navegación inferior y tres pestañas clínicas de al menos 44 px: Ingreso, Evolucionar y Visita.
- El rojo queda reservado para urgencia, alergia, error y hallazgos críticos.
- El texto clínico utiliza Inter. La identidad y los títulos de página usan una serif.
- Los prototipos solo contendrán pacientes sintéticos no identificables.
- No se modificará el código de la aplicación hasta validar el diseño.

## Propuestas aprobadas para v1

- Libre Baskerville reemplaza a Georgia dentro de Figma porque Georgia no está disponible en el entorno. El reemplazo se limita a identidad y títulos; no altera la lectura clínica.
- Se mantiene modo claro y oscuro.
- Debido al límite de un modo por colección del plan Figma Starter, Light y Dark se implementan temporalmente como colecciones semánticas paralelas. La migración futura a una sola colección con dos modos no cambia los nombres ni los valores.
- Texto clínico mínimo: 12 px. Controles táctiles: mínimo 44 × 44 px.
- Se racionaliza el espaciado en una escala estable; no se copiarán tamaños y separaciones inconsistentes del prototipo actual.
- Material 3 y Simple Design System se usan como referencia y posible fuente de iconos. Los componentes WardOS se construyen localmente para conservar una API clínica y los tokens propios.

## Brechas detectadas

### Existe en el código y falta en Figma

- 41 propiedades CSS raíz y modos claro/oscuro.
- Paleta clínica azul, verde de éxito, ámbar de advertencia y rojo crítico.
- Componentes funcionales de censo, tareas, actividad, ingreso, evolución y visita.
- Navegación de escritorio y navegación inferior móvil.

### Existe en Figma y falta en WardOS

- No hay objetos propios en el archivo nuevo.
- Están disponibles bibliotecas comunitarias generales, pero no un sistema clínico compatible con WardOS.

### Conflictos resueltos

- La tipografía Georgia del prototipo no está disponible en Figma: se sustituye por Libre Baskerville en usos editoriales.
- El prototipo tiene alias heredados con nombres verdes que resuelven a azul: no se reproducen; los nombres serán clínicos y semánticos.
- El prototipo contiene tamaños menores a 12 px y controles de prioridad de 28 px: el sistema nuevo aplica mínimo de lectura clínica y mínimo táctil.
- El paciente aparece como diálogo grande en computador: se reemplaza por una vista persistente lista-detalle para reducir navegación y pérdida de contexto.

## Alcance del sistema de diseño

- Colores primitivos y semánticos con modos Light/Dark.
- Espaciado, radios, tamaños estructurales y objetivos táctiles.
- Nueve estilos tipográficos y dos estilos de sombra.
- Componentes esenciales: botones, iconos, campos, insignias, alertas, prioridad, navegación, fila de paciente, cabecera clínica, pestañas, secciones desplegables, signos vitales, laboratorios y pendientes.
- Pantallas: Censo y Ficha del paciente para teléfono y computador.

## Fuera de alcance inmediato

- Código productivo o migración del prototipo.
- Funciones multiusuario, integración hospitalaria o datos reales.
- Cobertura visual de toda la biblioteca de patologías.
- Aplicaciones nativas separadas para iOS o Android.

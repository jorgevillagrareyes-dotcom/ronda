# WardOS Design Lab

Prototipo interactivo y gratuito para diseñar WardOS sin depender de límites de Figma.

## Alcance actual

- Censo adaptativo.
- Ficha persistente lista-detalle en computador.
- Ficha como pantalla independiente en teléfono.
- Ingreso, Evolucionar y Visita.
- Modo claro y oscuro.
- Búsqueda de pacientes sintéticos.
- Tendencias de laboratorio desplegables.
- Creación de una ficha verdaderamente vacía.
- Alergias condicionales y visibles solo cuando corresponde.
- Registro rápido de laboratorio con fecha de hoy y unidad predeterminada editable.
- Separación del contenido clínico al cambiar de paciente.
- Formularios de ingreso y evolución sin envío de datos.

## Seguridad

- No contiene datos reales o identificables.
- No se conecta a servidores externos.
- No modifica WardOS productivo.
- No guarda información clínica.

## Inicio

Ejecutar `server.mjs` con Node.js y abrir `http://127.0.0.1:8044`.

## Verificación

Ejecutar `verify.mjs`. Sus 20 controles validan estructura clínica mínima, comportamiento adaptativo, ingreso vacío, laboratorio rápido, ausencia de nombres reales conocidos y presencia de controles esenciales.

## Fuente de verdad

Las decisiones se documentan en:

- [[WardOS - Sistema de diseño adaptativo v1]]
- [[WardOS - Arquitectura de pantallas adaptativas v1]]
- [[WardOS - Handoff diseño adaptativo v1]]

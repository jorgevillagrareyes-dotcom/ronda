# WardOS — Arquitectura de pantallas adaptativas v1

Estado: propuesta aprobada para prototipo; pendiente prueba con usuarios.  
Alcance: Censo y Ficha del paciente en computador y teléfono.

## Decisiones confirmadas

- La navegación principal contiene Mi censo, Pendientes, Actividad y Configuración.
- El piloto inicial es individual.
- Ingreso, Evolucionar y Visita son tareas distintas sobre un mismo paciente.
- La evolución es escrita por el médico con ayuda de composición; WardOS no inventa datos.
- El modo visita debe mostrar tratamiento actual, resultados de hoy, evolución, pendientes y próximos pasos.
- Lo no registrado se omite del resumen clínico, salvo una advertencia de completitud relevante.

## Arquitectura general

```text
WardOS
├── Mi censo
│   ├── Priorización de llegada
│   ├── Buscar / filtrar
│   ├── Nuevo paciente
│   └── Ficha seleccionada
│       ├── Ingreso
│       ├── Evolucionar
│       └── Visita
├── Pendientes
├── Actividad
└── Configuración
    ├── Unidades predeterminadas
    ├── Preferencias de fecha y hora
    └── Apariencia
```

## Computador: patrón lista-detalle

### Estructura

1. Navegación lateral persistente.
2. Encabezado con fecha, búsqueda y Nuevo paciente.
3. Columna de censo, de 320–420 px según el ancho disponible.
4. Espacio del paciente seleccionado que utiliza el ancho restante.

### Comportamiento

- Seleccionar un paciente actualiza el detalle sin abrir un diálogo.
- La posición de desplazamiento del censo se conserva.
- La identidad, prioridad, alergias y alertas permanecen arriba del detalle.
- Ingreso, Evolucionar y Visita cambian el contenido del panel derecho.
- Pendientes y alertas urgentes son visibles sin abrir submenús.

### Censo

Cada fila muestra, en este orden:

1. Prioridad textual.
2. Identidad o código sintético.
3. Edad, día hospitalizado y cama.
4. Patología principal.
5. Número de pendientes activos.

La fila seleccionada usa barra lateral azul, borde y cambio de superficie. La prioridad no ocupa una tarjeta grande.

### Ficha del paciente

Orden recomendado del encabezado:

1. Identidad, edad, cama y servicio.
2. Día de hospitalización y días de antibióticos cuando corresponda.
3. Prioridad.
4. Alergias y alertas críticas.
5. Pestañas Ingreso, Evolucionar y Visita.

## Teléfono: patrón de pantalla enfocada

### Censo

- Encabezado simple con fecha, título y botón Nuevo paciente.
- Búsqueda inmediatamente debajo.
- Resumen corto: total de pacientes y pacientes para atención temprana.
- Lista vertical sin columnas laterales.
- Navegación inferior con cuatro destinos.

Tocar un paciente abre una nueva pantalla; no expande la ficha dentro de la lista.

### Ficha

- Flecha Volver, identidad compacta, servicio, día y prioridad.
- Alergia o alerta crítica inmediatamente después.
- Tres pestañas clínicas horizontales.
- Secciones clínicas desplegables de ancho completo.
- Navegación inferior permanece disponible.

### Secciones abiertas por defecto

- Resumen clínico.
- Estado de hoy.
- Pendientes.

### Secciones cerradas por defecto

- Antecedentes extensos.
- Tratamiento detallado cuando excede cuatro líneas.
- Laboratorios previos y tendencias.
- Imágenes previas.
- Historial de versiones.

## Modo visita

El modo visita traduce los cinco bloques clínicos acordados a una lectura operativa.

### Bloque 1 — Identificación

- Identidad, edad, cama y servicio.
- Día de hospitalización.
- Días de antibióticos por esquema activo.
- Alergias y alertas.

### Bloque 2 — Problemas y contexto

- Patologías de base relevantes.
- Patología principal de hospitalización.
- Objetivos activos del tratamiento.

### Bloque 3 — Ingreso y evolución

- Causa de hospitalización y anamnesis de ingreso.
- Estado hemodinámico y laboratorio al ingreso.
- Evolución breve día a día.
- Examen físico de hoy, detallado y dirigido por patología.

### Bloque 4 — Datos objetivos

Orden de laboratorio confirmado para visualización y texto:

1. Hemograma.
2. Electrolitos.
3. Perfil ácido-base e inflamatorio.
4. Perfil hepático.
5. Perfil renal.
6. Otros.

Las imágenes se presentan en un bloque separado y siempre incluyen el hallazgo o informe. Las tendencias se abren mediante un control compacto y expresan aumento, estabilidad o descenso.

### Bloque 5 — Gestión y plan

- Tratamiento actual.
- Plan escrito por médico o interno, rotulado simplemente “Plan”.
- Pendientes activos y vencidos.
- Próximo paso esperado.
- Necesidad de interconsulta como pendiente; WardOS no ejecuta la interconsulta.
- Sugerencias de evidencia en un bloque separado y subordinado al plan clínico.

## Ingreso clínico

### Principios

- El paciente nuevo comienza vacío.
- No se crean valores de ejemplo dentro de la ficha.
- Guardar no exige un motivo de edición en el flujo normal.
- La fecha de creación se registra automáticamente.
- Alergias usa primero Sí / No / Sin registrar. Si es Sí, se abre un campo breve para sustancia y reacción.
- Tabaco, alcohol y otras sustancias usan controles compactos y revelado condicional.

### Secciones

1. Identificación y episodio.
2. Motivo de ingreso.
3. Anamnesis próxima.
4. Anamnesis remota.
5. Alergias.
6. Medicación habitual.
7. Examen físico de ingreso.
8. Signos vitales.
9. Laboratorio de ingreso.
10. Imágenes y procedimientos.
11. Problemas clínicos.
12. Plan inicial y pendientes.

## Evolución diaria

### Encabezado automático

- Tipo: evolución, evento, preoperatorio, posoperatorio u otro definido.
- Fecha y hora actuales automáticas.
- No existe “fin del periodo”.

### Orden de captura

1. Subjetivo.
2. Estado general: perfusión, hidratación, dolor, deposiciones, diuresis y piel.
3. Signos vitales en lista vertical, con valor a la derecha.
4. Examen físico cardiopulmonar.
5. Examen físico dirigido por patología.
6. Laboratorio e imágenes.
7. Análisis.
8. Plan y pendientes.

### Composición SOAP

- El médico registra los datos.
- WardOS compone un borrador completo en formato SOAP.
- El borrador distingue dato confirmado de texto compuesto.
- Editar y guardar conserva el contenido; el historial es secundario y puede ocultarse.
- Copiar entrega texto base para el sistema hospitalario.

## Laboratorio

### Flujo rápido

1. Fecha = hoy por defecto.
2. Hora vacía salvo que el usuario la indique.
3. Buscar examen por nombre cotidiano.
4. Ingresar valor; la unidad predeterminada aparece junto al campo.
5. Registrar.

### Configuración

- Cada centro o usuario puede modificar unidades predeterminadas.
- El formulario avanzado conserva unidad de fuente y rango de referencia, pero no los muestra en el flujo rápido.
- Un resultado se vincula a su examen exacto; nunca se agrupa por error bajo “Glucosa”.

### Lectura de resultados anteriores

- Lista compacta por fecha.
- Valor, unidad y tendencia.
- Curva bajo demanda.
- Sin campos técnicos innecesarios en la vista clínica.

## Estados de interfaz obligatorios

Para Censo, Ingreso, Evolución, Visita y Pendientes deben diseñarse:

- Vacío real.
- Cargando.
- Guardado automático.
- Error recuperable.
- Sesión expirada con retorno seguro.
- Sin conexión temporal.
- Datos parciales.
- Dato crítico.

## Reglas adaptativas propuestas

- Menos de 720 px: patrón teléfono.
- 720–1099 px: navegación compacta; ficha en pantalla completa.
- Desde 1100 px: lista-detalle persistente.
- Desde 1440 px: columna de censo de hasta 420 px y contenido clínico en dos columnas.

Los puntos de corte se validarán con contenido realista; no se consideran decisiones clínicas.

## Criterios de aceptación visual

- Ningún control clínico esencial mide menos de 44 px en teléfono.
- Ningún texto clínico es menor de 12 px.
- La alergia se reconoce en menos de dos segundos al abrir la ficha.
- La prioridad se cambia o identifica sin recorrer la página.
- En computador, cambiar de paciente requiere una sola acción.
- En teléfono, llegar desde censo a modo visita requiere como máximo dos acciones.
- Un laboratorio nuevo puede registrarse sin completar unidad, fecha u hora manualmente cuando se usan los valores predeterminados.
- Los resultados anteriores no dominan la pantalla inicial.
- El modo visita no muestra campos vacíos como ruido.
- Tratamiento actual aparece antes del plan y los pendientes.

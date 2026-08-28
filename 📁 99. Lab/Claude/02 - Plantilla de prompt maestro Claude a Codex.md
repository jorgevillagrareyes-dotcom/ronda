# Plantilla de prompt maestro Claude → Codex

> Esta estructura es obligatoria para cada sesión. Claude debe sustituir todos los campos entre corchetes después de auditar el estado real.

## Título

WardOS — [nombre del incremento vertical]

## Resultado final esperado

[Una descripción observable del resultado para el usuario, no solo una lista de archivos o una intención técnica.]

## Contexto verificado

- Fecha de auditoría: [fecha].
- Bóveda fuente de verdad: `C:\Users\jorge\Documents\Codex\WardOS`.
- Aplicación vigente: `C:\Users\jorge\Documents\Codex\WardOS\application\wardos-pilot`.
- Versión observada: [versión].
- Estado de pruebas observado: [comando, cantidad y resultado].
- Hallazgo principal: [brecha demostrada mediante archivo, prueba, comportamiento o piloto].

## Lectura obligatoria antes de modificar

1. [archivo de decisión].
2. [especificación funcional].
3. [archivos de código].
4. [pruebas existentes].
5. [documentos clínicos o evidencia, si aplica].

## Decisiones confirmadas que debes preservar

- [decisión y fuente].

## Propuestas permitidas

- [propuesta que puede implementarse como experimento o diseño reversible].

## Preguntas abiertas que no debes cerrar

- [ambigüedad y forma de mantenerla abierta].

## Alcance de implementación

1. [capacidad funcional completa].
2. [cambios de interfaz teléfono y computador].
3. [modelo/API/persistencia].
4. [migración o compatibilidad].
5. [observabilidad, trazabilidad o recuperación].

## Fuera de alcance

- [exclusiones explícitas].

## Requisitos funcionales y clínicos

- [comportamiento verificable].
- No inventar, heredar ni completar datos clínicos no registrados.
- Separar plan humano y sugerencias de WardOS.
- Utilizar solo pacientes ficticios y no identificables en pruebas.

## Diseño y accesibilidad

- Teléfono: [flujo y ancho objetivo].
- Computador: [flujo y ancho objetivo].
- Objetivos táctiles esenciales de al menos 44 px.
- Foco visible, navegación por teclado, nombres accesibles y estados expresados con texto además de color.
- Mantener el diseño clínico legible, compacto y ordenado por relevancia.

## Persistencia, seguridad y compatibilidad

- [reglas de versión y migración].
- No borrar ni sobrescribir datos existentes de forma destructiva.
- Mantener autoría, fechas, procedencia y concurrencia optimista donde ya existan.
- No ampliar el uso a datos reales, alojamiento externo o integración hospitalaria.

## Pruebas obligatorias

### Automatizadas

1. [prueba de dominio].
2. [prueba HTTP/API].
3. [prueba estática o frontend].
4. [regresión de no invención y aislamiento entre pacientes].

### Visuales e interactivas

1. Probar en teléfono 390 × 844.
2. Probar en computador 1440 × 1024.
3. Recorrer [flujo de inicio a fin].
4. Confirmar ausencia de solapamiento, pérdida de texto, desplazamiento horizontal y errores de consola.

## Criterios de aceptación

- Dado [estado], cuando [acción], entonces [resultado observable].
- [repetir para cada comportamiento crítico].
- Todas las pruebas existentes y nuevas pasan.
- La evidencia visual corresponde al código final recargado.

## Documentación que debes actualizar

- [backlog/ADR/especificación/README].
- Registrar decisiones confirmadas, propuestas y preguntas abiertas sin mezclarlas.
- Actualizar recuentos de pruebas solo después de ejecutarlas.

## Entregables de Codex

1. Implementación terminada.
2. Pruebas y resultados exactos.
3. Resumen de archivos modificados.
4. Riesgos o preguntas no resueltas.
5. Instrucciones simples para que Jorge pruebe únicamente lo que requiere observación humana.

## Forma de trabajo

Trabaja de forma autónoma y extensa. Empieza inspeccionando el estado real. Haz supuestos razonables y reversibles. No te detengas para preguntas que no impidan trabajo seguro; reúne las preguntas para el final. No modifiques copias 0.1.0. No declares completado el incremento hasta verificar cada criterio contra evidencia actual.

## Preguntas para Jorge al final

- [solo preguntas cuya respuesta cambie materialmente el resultado].

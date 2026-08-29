# Refinamiento del tratamiento hospitalario — WardOS 0.9.0

## Contrato del módulo

WardOS registra lo escrito por el profesional para gestión y continuidad. No prescribe, no firma, no modifica la ficha hospitalaria y no deduce tratamientos desde el plan, los problemas, la anamnesis ni los medicamentos habituales.

Los tres conjuntos siguen separados:

1. **Medicamentos habituales:** antecedente del ingreso, conservado como texto de fuente humana.
2. **Tratamiento hospitalario:** registro estructurado de lo indicado o realizado durante la hospitalización.
3. **Cursos antimicrobianos:** módulo separado que calcula días exclusivamente desde una fecha registrada.

## 1. Categorías

Cada tratamiento nuevo permite seleccionar **Farmacológico** o **No farmacológico** y luego una categoría compatible.

Categorías farmacológicas:

- analgesia;
- antitrombótico;
- cardiovascular;
- endocrino o metabólico;
- gastrointestinal;
- medicamento respiratorio;
- fluidos o electrolitos;
- otro farmacológico.

Categorías no farmacológicas:

- nutrición;
- movilización o rehabilitación;
- soporte respiratorio;
- cuidado de dispositivos o drenajes;
- cuidado de heridas;
- reemplazo renal;
- monitorización;
- otro no farmacológico.

Los tratamientos creados antes de esta migración permanecen **Sin clasificar**. No se reclasifican automáticamente. El dominio rechaza combinaciones incompatibles, pero permite guardar “Sin categoría específica”.

## 2. Conciliación de medicamentos

La conciliación es una lista estructurada independiente. Cada ítem puede incluir nombre, dosis, vía y frecuencia habituales, decisión, motivo y un vínculo opcional a un tratamiento farmacológico de la misma hospitalización.

Decisiones disponibles:

- pendiente de conciliar;
- continuado durante hospitalización;
- suspendido temporalmente;
- suspendido;
- sustituido.

Suspender temporalmente, suspender o sustituir exige un motivo escrito. Continuar o sustituir no exige vínculo porque la conciliación puede realizarse antes de registrar el tratamiento hospitalario, pero la interfaz muestra claramente cuando no existe vínculo. Un ítem de conciliación nunca crea, edita ni cierra un tratamiento automáticamente.

## 3. Suspensiones temporales

Una suspensión es un intervalo propio, no un término del tratamiento. Por eso el estado base continúa siendo **Activo** y WardOS muestra el subestado derivado **Suspendido temporalmente**.

Al suspender se registra:

- fecha/hora, usando el momento de la acción solo si el usuario la deja vacía;
- motivo obligatorio;
- reanudación prevista opcional.

Al reanudar se registra fecha/hora y una nota opcional. Un tratamiento suspendido debe reanudarse antes de marcarlo completado o cancelado. Pueden existir varios intervalos sucesivos; solo uno puede permanecer abierto. Cada suspensión/reanudación incrementa la versión del tratamiento, conserva revisiones propias y genera auditoría.

## 4. Tratamiento condicional

El profesional puede marcar un tratamiento como condicional. En ese caso debe escribir una condición de al menos tres caracteres. WardOS la presenta literalmente en tratamiento actual, Modo visita y SOAP; no evalúa si la condición ocurrió ni genera una administración.

## 5. Posibles duplicaciones

La detección se aplica antes de crear un tratamiento nuevo y compara contra tratamientos activos de la misma hospitalización.

Algoritmo confirmado:

1. normalizar Unicode;
2. quitar tildes;
3. convertir a minúsculas;
4. reemplazar puntuación por espacios;
5. colapsar espacios;
6. advertir solo si el nombre normalizado es idéntico y los tipos no son explícitamente distintos.

La advertencia no bloquea definitivamente: el profesional puede **Registrar de todas formas**. No se usa una base farmacológica, no se comparan principios activos, marcas, dosis ni equivalencias. Por ello el resultado siempre se denomina “posible duplicación” y nunca “duplicación confirmada”.

## Versionado, seguridad e integración

- Cuatro migraciones nuevas (`017`–`020`) con reversa probada.
- Conflicto optimista en tratamiento y conciliación.
- Historial visible de tratamientos, conciliaciones y suspensiones.
- Aislamiento por equipo y episodio; capacidades de tratamiento ya existentes.
- CSRF y sesión obligatorios en mutaciones HTTP.
- SOAP vivo se actualiza solo mientras no haya sido editado por el profesional.
- Modo visita diferencia tratamiento activo, suspendido temporalmente y condicional.

## Decisiones abiertas

- Incorporar un catálogo farmacológico validado para detectar principios activos equivalentes o combinaciones. Requiere gobernanza clínica y no se asumió para el piloto.
- Decidir si una conciliación continuada debe exigir vínculo antes de cerrar el ingreso. Actualmente se permite sin vínculo y se hace visible.
- Definir categorías configurables por centro. La versión actual usa un conjunto transversal pequeño y explícito.

# Laboratory Result

**Versión:** 1.1 · **Estado:** Contrato I3 implementado en el piloto 0.4.0

## Definición

Un `LaboratoryResult` representa un resultado de laboratorio asociado a un paciente y episodio. El modelo es universal: no depende de una lista fija de exámenes ni del método utilizado para ingresarlo.

## Campos mínimos

- identificador inmutable;
- paciente y episodio;
- nombre original del examen;
- nombre normalizado o código, cuando exista;
- categoría;
- fecha y hora de la muestra y del resultado, cuando estén disponibles;
- tipo de resultado: cuantitativo, cualitativo, ordinal o texto;
- valor numérico y precisión, si corresponde;
- resultado mostrado;
- unidad;
- rango de referencia y bandera original del laboratorio, si están disponibles;
- muestra o espécimen;
- procedencia: individual, panel, texto pegado u otra;
- autor de la transcripción y fecha/hora;
- estado de revisión por el usuario;
- versión y correcciones.

## Métodos de ingreso

Los tres métodos producen la misma entidad:

1. ingreso individual;
2. panel configurable;
3. texto pegado con extracción propuesta y confirmación humana.

Para texto pegado se conserva el bloque original junto con los campos confirmados, permitiendo auditar errores de extracción.

## Series y curvas

Una serie agrupa resultados compatibles por:

- paciente y episodio;
- examen normalizado;
- espécimen;
- unidad compatible;
- método, cuando afecte comparabilidad.

WardOS no convierte unidades ni mezcla métodos automáticamente durante el MVP. Si una serie no es comparable, debe dividirse o advertirse.

Los valores cuantitativos se muestran como curva y tabla. Los cualitativos, microbiológicos y anatomopatológicos se muestran como tabla o cronología.

## Revisión

`AVAILABLE` significa que el resultado fue transcrito y confirmado por un usuario.  
`REVIEWED` exige una acción manual de revisión.  
`INCORPORATED` exige otra acción manual que declara incorporación a una decisión.  
Ningún estado demuestra que una conducta se ejecutó sobre el paciente.

## Decisiones confirmadas e implementadas en I3

- Catálogo base extensible por equipo, sin limitar el ingreso a leucocitos o PCR.
- Tipos cuantitativo, cualitativo, ordinal y texto.
- Tres vías convergen en `LaboratoryResult`: individual, panel persistente y texto pegado.
- Guardar panel o texto extraído no crea resultados; la creación ocurre en la confirmación explícita.
- El parser usa formato estricto, conserva el texto original y marca líneas no reconocidas sin adivinar analito, valor ni unidad.
- Toda corrección crea versión, conserva instantánea previa y motivo, y puede consultarse desde la interfaz.
- Una curva agrupa solo el mismo analito y la misma unidad normalizada exacta. El MVP no convierte unidades.
- WardOS calcula delta, porcentaje y dirección aritmética. `automaticClinicalAssessment` es siempre nulo.
- `Mejoró`, `empeoró`, `estable` o `incierto` solo constan como evaluación humana explícita.

## Reglas de seguridad

- No inventar unidades ni rangos de referencia.
- No usar rangos universales si el laboratorio de origen informa otros.
- Conservar siempre el valor original.
- Una corrección crea nueva versión.
- El parser de texto nunca guarda automáticamente sin confirmación.
- Un resultado cualitativo con números en su descripción no debe convertirse en cuantitativo por esa sola razón.

## Preguntas abiertas

- ¿Se usará un catálogo estándar como LOINC o un catálogo interno inicial?
- ¿Qué unidades podrán convertirse de forma segura?
- ¿Cómo se representarán gases con FiO₂, tipo de muestra y temperatura?
- ¿Qué estructura tendrán microbiología, antibiogramas y anatomía patológica?
- ¿Qué acción manual de revisión será más ergonómica en el flujo clínico? En I3 se usa un botón explícito.

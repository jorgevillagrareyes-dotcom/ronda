# Laboratory Panel

Version: 1.1

Status: Núcleo I3 implementado; priorización clínica y colores permanecen propuestos

> [!warning] Alcance
> Esta especificación clínica se conserva como propuesta; la priorización, interpretación visual y métricas requieren validación.

---

# Objetivo

El Laboratory Panel permite revisar la evolución de los exámenes de laboratorio de un paciente hospitalizado de manera rápida, organizada y orientada al razonamiento clínico.

Su propósito principal es evitar que el usuario deba abrir múltiples páginas para revisar resultados diarios.

El panel debe responder en menos de 15 segundos:

- ¿Qué exámenes están alterados?
- ¿Qué cambió desde ayer?
- ¿Cuál es el valor actual?
- ¿Cuál ha sido la tendencia?
- ¿Qué laboratorios son relevantes para esta patología?

---

# Principios de diseño

- Permitir que el usuario ordene o filtre lo importante; I3 no prioriza clínicamente de forma automática.
- Nunca ocultar el valor numérico.
- Mostrar siempre la tendencia.
- Permitir acceder al historial completo con un clic.
- Resaltar una bandera solo si procede de la fuente o de configuración local validada; no inventar normalidad.
- Adaptarse a la patología del paciente.
- Permitir cualquier examen, incluso si no existe en un panel preconfigurado.

## Formas de ingreso

WardOS admitirá tres métodos:

1. **Examen individual:** nombre, categoría, valor o resultado cualitativo, unidad, rango, fecha y procedencia.
2. **Panel:** ingreso simultáneo de un conjunto configurable, como hemograma, bioquímica, electrolitos, perfil hepático, coagulación o gases.
3. **Texto pegado:** el usuario pega un bloque del sistema hospitalario; WardOS propone una extracción estructurada y el usuario confirma antes de guardar.

El catálogo es extensible. Todo resultado numérico seriado puede generar una curva. Microbiología, anatomía patológica y otros resultados cualitativos se muestran como tabla o cronología.

---

# Estructura

Cada examen debe mostrar cinco elementos.

1. Nombre
2. Valor actual
3. Unidad
4. Valor normal
5. Tendencia

Ejemplo

PCR

67 mg/L

VN <5

↓↓

120 → 90 → 67

---

Creatinina

1.42 mg/dL

VN 0.7-1.2

↑

0.9 → 1.1 → 1.42

---

Hemoglobina

10.8 g/dL

VN 13-17

=

10.9 → 10.8 → 10.8

---

# Colores

**Propuesta no implementada en I3.** Normal, anormal o crítico solo pueden colorearse usando una bandera de la fuente o una configuración validada del centro. La dirección matemática de una serie usa presentación neutral: un ascenso o descenso no equivale por sí mismo a mejoría o empeoramiento.

---

# Organización

El panel se divide en dos grupos.

## Laboratorios prioritarios

Relacionados con los problemas activos.

Siempre aparecen primero.

Ejemplo

Paciente con neumonía

- PCR
- Leucocitos
- Procalcitonina
- Lactato
- Creatinina

---

Paciente con AKI

- Creatinina
- BUN
- Potasio
- Sodio
- Bicarbonato

---

Paciente con hepatopatía

- Bilirrubina
- INR
- Albúmina
- Transaminasas

---

## Todos los laboratorios

Lista completa organizada por categorías.

- Hemograma
- Bioquímica
- Perfil hepático
- Coagulación
- Electrolitos
- Gases
- Hormonas
- Microbiología

---

# Tendencias

Toda serie cuantitativa comparable puede mostrar automáticamente:

Valor de hoy.

Valor de ayer.

Valor de hace dos días.

Dirección aritmética del cambio.

Variación absoluta.

Variación porcentual.

Ejemplo

PCR

220

↓

170

↓

90

Cambio absoluto

-130 mg/L

Cambio porcentual

-59%

## Curvas obligatorias

Los exámenes seriados deben poder verse como curvas por fecha o día de hospitalización. La curva:

- conserva cada valor numérico, unidad y procedencia;
- muestra el valor actual y la dirección respecto al anterior;
- permite comparar al menos los últimos días disponibles;
- no interpreta automáticamente mejoría o deterioro cuando el significado depende de la patología;
- distingue resultado ingresado de resultado revisado por el usuario;
- se adapta a pantallas pequeñas sin ocultar los valores.

El usuario puede ingresar manualmente nuevos resultados desde la evolución diaria. El sistema registra autor, fecha, hora y procedencia de la transcripción.

---

# Valores de referencia

- La unidad se conserva tal como fue transcrita y confirmada.
- El rango o bandera se muestra solo si la fuente lo informó o existe configuración local validada.
- Método y espécimen son opcionales, pero pueden determinar comparabilidad.
- WardOS no completa rangos universales ni concluye normalidad ante un rango ausente.

## Implementación I3 disponible

- catálogos base y extensión por equipo;
- ingreso individual, panel persistente y texto pegado con confirmación línea a línea;
- borradores en servidor que no crean resultados;
- estados manuales disponible, revisado e incorporado a decisión;
- corrección e historial por resultado;
- curva por analito y unidad normalizada exacta, delta absoluto/porcentual y dirección aritmética;
- evaluación clínica automática siempre nula.

---

# Integración

Cada laboratorio puede asociarse a:

- Problemas clínicos.
- Medicamentos.
- Antibióticos.
- Evoluciones.
- Planes.
- Pendientes.

---

# Funciones posteriores

- Comparación entre fechas.
- Copiar laboratorios a evolución.
- Filtrar por problema clínico.
- Mostrar únicamente alterados.
- Mostrar únicamente solicitados hoy.

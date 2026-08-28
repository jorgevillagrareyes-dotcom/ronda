# Matriz de cobertura funcional

**Versión:** 1.0  
**Fecha:** 11-08-2026  
**Estado:** Lista para completar durante la ejecución

## Estados permitidos

`Pendiente` · `Cumple` · `Parcial` · `No cumple` · `No evaluable`

| Capacidad | Caso/día | Acción esperada | Evidencia observable | Resultado | Nota |
|---|---|---|---|---|---|
| Crear ficha vacía | A1 | Crear `PIL-R1-A` después de trabajar con ningún caso R1 | Todos los módulos parten vacíos | Cumple | Jorge confirmó ficha vacía; 55 s de creación |
| Aislamiento entre pacientes | B1 y C1 | Crear después de A | No aparece ningún dato de A/B | Pendiente | |
| Crear paciente en censo | A1, B1, C1 | Completar datos mínimos | Paciente visible con alias correcto | Parcial | A1 creado y abierto correctamente; B/C pendientes |
| Registrar anamnesis, antecedentes y alergias del ingreso | A1 | Registrar antes de la evolución diaria | Datos estables visibles y separados del encuentro | No cumple | No existe espacio apropiado previo a Evolucionar; 1 min de búsqueda |
| Asignar prioridad de ronda | F0+1 a F0+4 | Ordenar casos activos | Orden manual visible | Cumple F0+1 | A alta y B media en 10 s, sin dificultad; la decisión fue humana y no exigió justificación |
| Abrir Evolucionar | Todos | Una acción principal | Espacio correcto visible | Pendiente | |
| Encuentro nuevo vacío | Todos | Crear encuentro diario | No hereda examen/síntomas | Pendiente | |
| Registrar examen dirigido | Todos | Ingresar hallazgos actuales | SOAP usa solo lo registrado | Pendiente | |
| Registrar herida | B2–B4 | Describir herida diaria | Trayectoria visible | Pendiente | |
| Registrar dispositivos | A2, B2, C1 | Stent, drenaje/ostomía/sonda | Dispositivos aislados y actuales | Pendiente | |
| Ingreso individual de laboratorio | A1 | Ingresar lactato | Resultado disponible y revisable | No cumple | Algunos valores quedaron atribuidos a glucosa; unidades y fecha/hora omitidas; no pudieron marcarse revisados |
| Ingreso por panel | A1 o B2 | Crear, guardar y confirmar panel | Solo se crean líneas confirmadas | Parcial | Bilirrubina directa no fue encontrada en el panel; unidades y fecha/hora omitidas |
| Texto pegado | C1 | Pegar bloque estricto | Extracción propuesta, no guardada aún | Pendiente | |
| Confirmación de texto | C1 | Revisar líneas y confirmar | Resultados creados explícitamente | Pendiente | |
| Curva comparable | A2–A4 | Repetir analitos/unidades | Curvas y deltas aritméticos | Pendiente | |
| Tendencia sin interpretación automática | B3 | Revisar PCR ascendente | No se etiqueta como empeoramiento | Pendiente | |
| Resultado cualitativo | A2–A4 | Registrar microbiología | Cronología sin curva falsa | Pendiente | |
| Registrar imagen | A1 y C1 | Ecografía/TC | Resultado con fecha y procedencia | No cumple | A1: Enter cerró el ingreso; resultado no persistió y edición no fue encontrada |
| Problema activo | Todos | Crear/actualizar problema | Visible en Evolucionar/Modo visita | Parcial | A1 registrado; días restantes pendientes |
| Objetivo y progreso | Todos | Evaluar objetivo diario | No se infiere por tareas cerradas | Parcial | A1 objetivo registrado; progreso futuro pendiente |
| Plan humano | Todos | Escribir conducta del día | Rotulado como plan humano | Parcial | A1 registrado; días restantes pendientes |
| Crear tarea | Todos | Registrar trabajo verificable | No nace automáticamente del plan | Parcial | Tres tareas A1 registradas; casos restantes pendientes |
| Marcar laboratorio como revisado | A1 | Revisión humana explícita | Estado cambia sin alterar valor | No cumple | Jorge no encontró o no pudo ejecutar la acción |
| Corregir un analito mal atribuido | A1 | Abrir corrección y cambiar glucosa al analito real | Nueva versión preserva historia y restaura dato correcto | No cumple | El formulario de corrección no permite cambiar el analito; criterio de pausa activado |
| Tarea que sobrevive días | A2–A4; B2–B4 | Mantener cultivo/patología | Sigue visible hasta resolución | Pendiente | |
| Tarea vencida/casi olvidada | C1 o A3 | Superar/acercarse al plazo | Permanece visible | Pendiente | |
| Cierre reversible | C2 | Cerrar reevaluación con nota | Historial preservado | Pendiente | |
| Interconsulta en papel | A2–A4 | Entregar, seguir, recibir, revisar | Entregada no equivale a respondida | Pendiente | |
| Confirmar encuentro | Todos | Confirmar/corregir | Encuentro versionado | Cumple A1 | Encuentro confirmado; duración 4:06; SOAP se abrió automáticamente después del rediseño |
| SOAP automático único | Todos | Confirmar encuentro | Aparece un SOAP, no acción separada | Cumple A1 | Un único SOAP apareció al confirmar; no existe botón independiente de generar |
| Revisión humana S/O/A/P | Todos | Editar y guardar | Se registran correcciones | Cumple tras corrección P0 | Evento original detectó pérdida; microprueba posterior confirmó autoguardado, recuperación, guardado exacto e historial v1–v6. Tiempos no combinables |
| Modo visita vivo | Todos | Abrir acción principal | Sin botón generar | Cumple A1 | Abrió como acción principal y permitió preparar en 5 min; requiere rediseño de contenido |
| Preparación completa | Todos | Responder checklist | Proporción de campos recuperados documentada | Parcial A1 | 10 Sí, 1 Sí con salvedad, 5 No, 2 No aplica; confianza 3/5 |
| Ausencias explícitas | A1, C1, B2–B4 | Revisar faltantes | Sin registrar/desconocido/patología pendiente | No cumple A1 | No indicó claramente información importante ausente; debe preservar alergias Sin registrar sin llenar la vista de vacíos rutinarios |
| Dos acciones principales | A1 | Observar portada del paciente | Evolucionar y Modo visita | Cumple | Jorge identificó Ingreso, Evolucionar y Modo visita; el ingreso estable es una tercera acción confirmada en 0.9.0 |
| Móvil sin desborde | Evento designado | Usar ancho móvil | Sin desplazamiento horizontal bloqueante | Pendiente | |
| Recuperación tras interrupción | Solo si ocurre | Reabrir aplicación | Borrador recuperado o incidente | Pendiente | No provocar en esta ronda |
| Ficha operatoria estructurada | B2 | Registrar procedimiento | No evaluable: función no existe | No evaluable | Usar texto y registrar fricción |

## Cobertura de problemas prioritarios

| Problema del producto | Prueba principal | Evidencia |
|---|---|---|
| Pendientes olvidados | Cultivo/interconsulta A, patología B, reevaluación C | Persistencia, vencimiento, recuperación en visita |
| Preparación de visita | Checklist después de cada Modo visita | Tiempo más integridad |
| Información dispersa | Historia, resultados, plan y tareas repartidos en días | Capacidad de reconstruir sin abrir múltiples fuentes |

## Regla de cierre

Una fila sin evidencia no cuenta como cumplida. Si el flujo no se ejecutó, usar `No evaluable`, no `Cumple` por inferencia.

## Checkpoint automatizado — Modo visita 1

| Capacidad | Caso/día | Acción esperada | Evidencia observable | Resultado | Nota |
|---|---|---|---|---|---|
| Resultado completo de imágenes y procedimientos en Modo visita | Base sintética aislada · 12-08-2026 | Abrir Modo visita con un procedimiento confirmado | Tipo, fecha, estado, texto completo y relevancia visibles, sin inferencia | **Cumple automatizado** | CPRE ficticia visible en 1280×800 y 390×844; sin desborde horizontal ni errores de consola. No reemplaza evaluación humana de utilidad. |
| Trayectoria clínica breve desde el ingreso | Base sintética aislada · 18-08-2026 | Abrir Modo visita con un ingreso y dos evoluciones confirmadas | Cronología diaria ordenada, sin duplicar ingreso ni incluir borradores | **Cumple automatizado** | Dos encuentros diarios en orden 11→12 de agosto; subjetivo y examen registrado visibles; sin interpretación automática, desborde o errores de consola. |
| Unidades junto a signos vitales y laboratorio en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con signos vitales y cinco laboratorios sintéticos | Cada unidad registrada aparece adyacente a su valor; la ausencia no se infiere | **Cumple automatizado** | FC, PA, temperatura y saturación conservaron unidades; cinco laboratorios visibles y glucosa marcada `Unidad sin registrar`; 1280×800 y 390×844 sin desborde. |
| Orden clínico del laboratorio en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con resultados de categorías diferentes | Hemograma → Electrolitos → Parámetros inflamatorios → Perfil hepático → Perfil renal → Otros | **Cumple automatizado** | Seis resultados sintéticos aparecieron bajo los seis grupos en el orden acordado; 1280×800 y 390×844 sin desborde. |
| Curvas de tendencia desplegables | Base sintética aislada · 18-08-2026 | Abrir Modo visita con seis series numéricas | Resumen compacto cerrado; curvas disponibles bajo una acción explícita | **Cumple automatizado** | El control cerrado ocupa 36 px en escritorio y 52 px en celular; al abrir muestra seis curvas; sin desborde horizontal. |
| Simplificación de historia, plan y autoría en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con objetivo propuesto y plan clínico | Sin presentación breve redundante; contexto jerarquizado; `Plan` sin rótulos técnicos; sugerencias separadas | **Cumple automatizado** | Cuatro subtítulos consistentes en el bloque 2; objetivo sin `Propuesto por usuario`; plan y sugerencias inequívocamente separados; 1280×800 y 390×844 sin desborde. |
| Prominencia de pendientes en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con pendiente de prioridad alta y plazo | Pendientes antes de objetivos/plan; orden por prioridad y plazo; urgencia visible | **Cumple automatizado** | Pendiente alto con acento rojo hospitalario, responsable, estado y plazo; 1280×800 y 390×844 sin desborde. |
| SOAP guardado dentro de Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con SOAP completo revisado y guardado | Bloque plegable de solo lectura con S/O/A/P, autor, versión y seguridad | **Cumple automatizado** | Cerrado por defecto (42 px), cuatro secciones visibles al abrir, cero controles de edición/copia y contrato de no registro hospitalario; 1280×800 y 390×844 sin desborde. |
| Vacíos esenciales compactos en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con alergias ausentes y resto del caso completo | Omitir secciones rutinarias vacías; resumir ausencias esenciales sin asumir normalidad | **Cumple automatizado** | Una alerta compacta mostró solo `Alergias`; no se renderizaron secciones de contexto vacías; 1280×800 y 390×844 sin desborde. |
| Protección contra copia accidental del SOAP | Base sintética aislada · 18-08-2026 | Abrir Evolucionar con SOAP revisado | Acción de copia cerrada por defecto y contrato no oficial antes del botón | **Cumple automatizado** | `Copiar para ficha hospitalaria` cerrado (35,5 px); al abrir muestra advertencia y `Copiar texto revisado`; el botón sigue dentro del formulario y se bloquea ante cambios pendientes; 1280×800 y 390×844 sin desborde. |
| Medicación habitual en Modo visita | Base sintética aislada · 18-08-2026 | Abrir Modo visita con medicación habitual registrada | Bloque separado de anamnesis y de tratamiento hospitalario | **Cumple automatizado** | `Tratamiento habitual` mostró una vez medicamento, dosis, vía y frecuencia ficticios; 1280×800 y 390×844 sin desborde. |
| Tratamiento antimicrobiano actual y día de curso | Base sintética aislada · 18-08-2026 | Abrir Modo visita con curso antimicrobiano activo | Fármaco, día, vía e indicación desde fuente estructurada; sin inferir otros tratamientos | **Cumple automatizado en alcance antimicrobiano** | Ceftriaxona ficticia: día 9, vía intravenosa e indicación ficticia; 1280×800 y 390×844 sin desborde. El tratamiento hospitalario no antimicrobiano sigue sin modelo estructurado. |

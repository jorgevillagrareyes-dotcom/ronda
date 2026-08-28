# WardOS — cierre automatizado de Ronda 1

**Fecha de cierre:** 18-08-2026  
**Alcance:** rediseño de Modo visita y automatización verificable de la Ronda 1  
**Seguridad de datos:** solo datos sintéticos; la base del piloto asociada a `127.0.0.1:8042` no fue modificada durante la validación visual.

## Resultado ejecutivo

- El Frente B queda en **11 de 12 ítems cerrados**, más la subunidad antimicrobiana del ítem 1 completada.
- La única parte abierta del ítem 1 es el tratamiento hospitalario no antimicrobiano, porque WardOS todavía no dispone de una fuente estructurada que permita distinguir con seguridad una indicación, una prescripción vigente y una administración.
- La regresión final aprobó **109 de 109 pruebas**. También aprobaron la compilación de Python y la validación sintáctica de JavaScript.
- La revisión visual se realizó en escritorio `1280 × 800` y celular `390 × 844`, sin desborde horizontal.
- La caché estática quedó identificada como `wardos-pilot-v0.9.0-visit-14`.

## Unidades cerradas de Modo visita

1. Trayectoria clínica desde el ingreso, basada solo en encuentros diarios confirmados y sin inferir mejoría o deterioro.
2. Unidades registradas junto a signos vitales y laboratorios; ausencia declarada como `Unidad sin registrar`.
3. Laboratorio ordenado por Hemograma, Electrolitos, Parámetros inflamatorios, Perfil hepático, Perfil renal y Otros.
4. Curvas de tendencia cerradas por defecto, con deltas aritméticos sin interpretación clínica automática.
5. Jerarquía visual simplificada: se eliminó la presentación breve redundante, el plan se rotula como `Plan` y las sugerencias WardOS quedan separadas.
6. Pendientes destacados y ordenados por prioridad y plazo, con responsable, estado y fecha cuando fueron registrados.
7. Último SOAP guardado disponible en Modo visita, en solo lectura, cerrado por defecto y con sus cuatro secciones.
8. Omisión de secciones rutinarias vacías y alerta compacta de información esencial pendiente.
9. Copia del SOAP protegida bajo una acción desplegable y con aviso explícito de que no registra en la ficha hospitalaria.
10. Tratamiento habitual separado del tratamiento hospitalario y mostrado solo cuando fue registrado.
11. Tratamiento antimicrobiano actual con fármaco, día, vía e indicación, basado únicamente en cursos activos registrados.

## Frente A — piloto longitudinal

El alcance automatizable conservado es:

- 10 encuentros simulados.
- 3 priorizaciones.
- 4 jornadas longitudinales.

La entrevista final, la carga subjetiva, la utilidad clínica y la percepción de seguridad requieren evaluación humana. La automatización no sustituye esa validación.

## Decisiones clínicas y de producto preservadas

- WardOS no interpreta ausencia de registro como normalidad.
- WardOS no convierte el texto libre del plan en un tratamiento vigente o administrado.
- Todo contenido clínico generado permanece como borrador médico revisable y no equivale a registro institucional.
- Las sugerencias WardOS se mantienen separadas del plan escrito por el profesional.
- No se usaron datos reales ni identificables.

## Única unidad funcional pendiente del Frente B

Crear un modelo estructurado de tratamiento hospitalario no antimicrobiano. Antes de implementarlo se debe decidir, como mínimo:

- medicamento, dosis, vía y frecuencia;
- modalidad programada o según necesidad;
- fechas de inicio y suspensión;
- indicación;
- estado de conciliación;
- procedencia humana y trazabilidad;
- distinción entre indicación, prescripción vigente y administración.

No corresponde cerrar esta unidad por inferencia clínica desde el plan.

## Pregunta abierta adicional

Definir si la acción de copiar un SOAP debe mantener el estado `COPIED` o registrarse únicamente como un evento de auditoría sin cambiar el estado del borrador.

## Evidencia técnica

- Compilación: `src`, `scripts` y `tests` sin errores.
- JavaScript: `public/app.js` válido.
- Regresión final: **109/109 pruebas aprobadas** en 102,265 segundos.
- Fixture reutilizable: `scripts/seed_visit_mode_qa.py`.
- Validación visual: instancia aislada en puerto 8045 y base SQLite temporal; la base del usuario asociada a 8042 quedó intacta.
- Limpieza: 8045 quedó libre. Al cierre, 8042 no estaba escuchando; esta sesión no lo detuvo ni lo reinició.

## Próximo bloque recomendado

1. Diseñar y acordar el modelo de tratamiento hospitalario no antimicrobiano.
2. Implementarlo con trazabilidad humana y estados explícitos.
3. Integrarlo en ingreso, evolución y Modo visita.
4. Ejecutar la revalidación humana breve de los flujos modificados.
5. Completar las 4 jornadas del piloto longitudinal y la evaluación final.

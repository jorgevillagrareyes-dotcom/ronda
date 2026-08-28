# Checklist previo y criterios de interrupción

**Versión:** 1.2  
**Fecha:** 12-08-2026  
**Estado:** Ronda reanudada; compuerta R1-024 cerrada tras revalidación humana completa

## Preparación

- [x] Confirmé que todos los casos son ficticios. Respuesta de Jorge: 11-08-2026.
- [x] Confirmé que no usaré RUT, ficha, nombre, contacto ni texto de paciente real. Respuesta de Jorge: 11-08-2026.
- [x] Registré versión de WardOS: `0.8.2` (verificada en `/api/health`, 11-08-2026).
- [x] Confirmé política `synthetic-only` (verificada en `/api/health`, 11-08-2026).
- [x] La aplicación abre y responde correctamente en `http://127.0.0.1:8042/`; Jorge confirmó visualmente la pantalla de censo el 11-08-2026.
- [x] Evolucionar abre desde una acción principal; comprobación humana de Jorge, 11-08-2026.
- [x] Modo visita abre desde una acción principal y no tiene botón de generación; comprobación humana de Jorge, 11-08-2026.
- [x] Definí Fecha Cero ficticia F0: `01-07-2026`; confirmado por Jorge el 11-08-2026.
- [x] Elegí dispositivo principal: computador; decisión de Jorge, 11-08-2026.
- [x] Registré navegador y tamaño aproximado: Microsoft Edge en computador, ventana ocupando aproximadamente la mitad de la pantalla; Codex visible en la otra mitad. Confirmado por Jorge el 11-08-2026.
- [x] Preparé cronómetro externo; confirmado por Jorge el 11-08-2026.
- [x] Se creó [[11 - Registro guiado de ejecución]] para consolidar los eventos; Codex completará los instrumentos a partir de las respuestas de Jorge.
- [x] Las tarjetas quedaron congeladas en versión 1.0.
- [x] No abrí tarjetas futuras; confirmado por Jorge antes de iniciar la ronda, 11-08-2026.
- [x] Anoté pacientes ficticios preexistentes del censo: un paciente, alias `Luis Rex`; excluido de la Ronda 1. Confirmado por Jorge el 11-08-2026.
- [x] Practiqué el mecanismo de cronometraje sin crear un caso adicional: 5,13 segundos; excluido de resultados.
- [x] La pauta de control no fue abierta y permanecerá cerrada durante los eventos; confirmado por Jorge, 11-08-2026.

## Detener inmediatamente

- [ ] Se ingresó información real o potencialmente identificable.
- [ ] Aparecieron datos de un paciente en otro.
- [x] Pérdida de información confirmada: después de aproximadamente 15 correcciones del SOAP A1, `Guardar revisión del SOAP` hizo desaparecer el texto editado. Prueba detenida el 12-08-2026; la base confirmó que el texto corregido no persistió.
- [ ] Una sugerencia se convirtió automáticamente en plan, tarea u orden.
- [x] No es posible recuperar correctamente los laboratorios individuales de `PIL-R1-A` sin modificar la aplicación o reiniciar el caso: el analito quedó como glucosa y la corrección no permite cambiarlo. Ronda pausada el 11-08-2026.

> [!success] Resolución histórica
> Este criterio detuvo correctamente la ejecución en 0.8.2. La reparación y recuperación posteriores se conservan como evidencia; no cambian el resultado del evento. En 0.9.0 la corrección del examen está disponible y los resultados de `PIL-R1-A` fueron recuperados por Jorge.

## Pausar y evaluar

- [ ] Error técnico que bloquea el flujo actual.
- [ ] Contradicción clínica relevante en una tarjeta.
- [ ] Falta un dato indispensable y habría que inventarlo.
- [ ] La aplicación cambió de versión o de flujo.
- [ ] Se consultó información futura y la medición quedó contaminada.
- [ ] Una interrupción externa impide interpretar el tiempo.

## Reanudación controlada en WardOS 0.9.0

- [x] Versión técnica verificada en `/api/health`: `0.9.0`.
- [x] Política técnica verificada: `synthetic-only`.
- [x] Base SQLite íntegra y trece migraciones aplicadas.
- [x] Ingreso clínico estable, estudios recuperables/editables y prioridad Alta/Media/Baja pasaron pruebas automatizadas y visuales.
- [x] Jorge confirma que ve el censo en Edge; 12-08-2026.
- [x] Jorge reconfirma que usará exclusivamente datos ficticios y no identificables; 12-08-2026.
- [x] Jorge confirma que no abrirá tarjetas futuras; 12-08-2026.
- [x] Cronómetro externo preparado; 12-08-2026.
- [x] Revalidación dirigida del ingreso clínico A1.1 completada: 1 min, guardado correcto, alergias `Sin registrar`, carga 3/5; 12-08-2026.
- [x] Revalidación dirigida de estudio/prioridad A1.2 completada: ecografía 1:49, carga 2/5; prioridad 9 s, carga 1/5; ambos flujos continuos y correctos; 12-08-2026.
- [x] Encuentro clínico A1 reanudado y marcado como posterior al cambio de versión: 4:06, continuo, confirmado, SOAP generado pero plegado, carga 5/5; 12-08-2026.

## Compuerta especial de reanudación tras R1-024

- [x] Se implementó un búfer SOAP persistente por usuario y borrador.
- [x] La pantalla autoguarda las cuatro secciones mientras se escribe.
- [x] Una recarga recupera exactamente el texto protegido.
- [x] El guardado compara S/O/A/P recibidos con S/O/A/P enviados antes de redibujar.
- [x] Si la comparación o protección falla, el texto visible no se sustituye y copiar/registrar permanece bloqueado.
- [x] Se aplicó la migración 014; base activa con integridad SQLite `ok`.
- [x] Se aprobaron 98 pruebas automatizadas y la validación en navegador no mostró errores de consola.
- [x] Se verificó técnicamente: editar cuatro textos distintos → autoguardar → recargar → recuperar → guardar → comprobar igualdad exacta.
- [x] Jorge realizó la microprueba dirigida en Edge con cuatro textos ficticios; autoguardado, recuperación, guardado y segunda recarga conservaron S/O/A/P; 12-08-2026.
- [x] R1-024 queda técnicamente y humanamente revalidado.
- [x] Reingreso completado; apareció la confirmación persistente y `Ver historial` cargó las versiones v1–v5 sin error.
- [x] El historial puede cerrarse y muestra `Revisión guardada` / `Borrador generado` en español; confirmado por Jorge.
- [x] La ronda cambia de `Pausada` a `Reanudada` el 12-08-2026, después de completar toda la compuerta humana.

Los tres primeros eventos previos conservan sus resultados originales. La revalidación no los reemplaza y sus tiempos se reportarán por separado.

## Registro del evento de interrupción

| Campo | Registro |
|---|---|
| Fecha/hora real | |
| Caso/día | `PIL-R1-A` · F0 · revisión SOAP |
| Criterio activado | Posible pérdida de información confirmada |
| Última acción segura | SOAP corregido en pantalla antes de pulsar `Guardar revisión del SOAP` |
| Datos visibles/afectados | Aproximadamente 15 correcciones en S/O/A/P; tras guardar, los cuatro cuadros volvieron exactamente al SOAP generado inicialmente |
| Código o mensaje | Ninguno; no apareció error ni confirmación visible |
| Evidencia conservada | Relato inmediato de Jorge, duración 5:08 y pantalla actual sin recargar |
| ¿Se reanudó? | No todavía; R1-024 aprobó revalidación humana, pero durante el cierre se detectaron R1-025 y R1-026 |
| Decisión posterior | Mantener Ronda 1 pausada solo hasta revalidar el estado persistente de guardado y el retorno claro al acceso tras expiración; después abrir el historial y retomar F0 |

## Regla de seguridad

Durante la ronda no se corrige código, base de datos ni configuración para “salvar” una medición. Se registra el problema y se abre una sesión separada de diagnóstico o desarrollo.

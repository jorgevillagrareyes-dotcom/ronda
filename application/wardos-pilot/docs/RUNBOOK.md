# Manual operativo reproducible de I0–I7

## 1. Preparación diaria

1. Confirma que trabajas en la carpeta correcta.
2. Verifica que `.env` exista y continúe con `WARDOS_ENV=development`.
3. Ejecuta `python scripts/check.py`.
4. Comprueba `Integridad SQLite: ok`.
5. Inicia `python scripts/run.py`.
6. Abre `http://127.0.0.1:8042/api/health` y verifica `status: ok` y `dataPolicy: synthetic-only`.
7. Abre la aplicación, inicia sesión y confirma el banner de simulación.

## 2. Detención normal

1. Termina cualquier formulario en curso o cancélalo.
2. Cierra sesión desde la aplicación.
3. En la consola del servidor, presiona `Ctrl+C` una vez.
4. Espera el mensaje `Detención solicitada`.
5. No apagues el equipo durante una escritura.

## 3. Respaldo manual

Realizar con el servidor detenido durante el piloto local.

### Windows

```powershell
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
New-Item -ItemType Directory -Force backups | Out-Null
Copy-Item data\wardos.sqlite3 "backups\wardos-$stamp.sqlite3"
```

Luego verifica el respaldo sin modificarlo:

```powershell
$env:WARDOS_DATABASE_PATH = (Resolve-Path "backups\wardos-$stamp.sqlite3")
py -3.12 scripts\check.py
Remove-Item Env:WARDOS_DATABASE_PATH
```

### macOS/Linux

```bash
stamp=$(date +%Y%m%d-%H%M%S)
mkdir -p backups
cp data/wardos.sqlite3 "backups/wardos-$stamp.sqlite3"
WARDOS_DATABASE_PATH="backups/wardos-$stamp.sqlite3" python3.12 scripts/check.py
```

Conserva el respaldo fuera del repositorio. Aunque los casos sean ficticios, evita enviarlos automáticamente a servicios externos.

## 4. Restauración ensayada

1. Detén el servidor.
2. Conserva el archivo actual con un nombre de cuarentena; no lo sobrescribas de inmediato.
3. Copia el respaldo seleccionado como `data/wardos.sqlite3`.
4. Ejecuta `scripts/check.py`.
5. Inicia el servidor.
6. Verifica login, censo y actividad.
7. Registra manualmente fecha, respaldo usado y resultado.

La restauración no se considera probada si solo se verificó que el archivo existe.

## 5. Actualización de código y migraciones

1. Obtén una copia de respaldo verificada.
2. Detén el servidor.
3. Reemplaza el código o cambia a la versión indicada.
4. Ejecuta pruebas automáticas.
5. Ejecuta `scripts/check.py`; este comando aplica migraciones pendientes.
6. Inicia y completa una prueba funcional breve.
7. Si falla una migración, conserva archivos y logs; no edites manualmente la base.

Las reversiones documentadas existen solo para pruebas en bases sintéticas descartables. La recuperación de una base activa usa el respaldo verificado previo a la migración; no se ejecuta una reversión destructiva sobre datos de trabajo.

## 6. Incidentes

### No inicia

- confirma Python 3.12;
- revisa que el puerto no esté ocupado;
- verifica permisos de escritura en `data`;
- ejecuta `scripts/check.py`;
- conserva el `requestId` y el error completo.

### Sesión no funciona

- verifica fecha y hora del equipo;
- confirma que las cookies estén habilitadas;
- elimina únicamente la cookie del sitio, no toda la base;
- vuelve a iniciar sesión;
- no restablezcas contraseñas editando SQLite.

### Integridad distinta de `ok`

- detén inmediatamente el servidor;
- no sigas escribiendo;
- conserva una copia del archivo y sus `-wal`/`-shm` si existen;
- restaura el último respaldo validado en una ruta nueva;
- investiga antes de reemplazar el original.

### Sospecha de dato real

- detén el uso;
- no copies ni compartas pantallas;
- registra el incidente sin repetir el dato identificable;
- conserva la evidencia mínima necesaria bajo acceso restringido;
- solicita evaluación de privacidad antes de decidir corrección o eliminación.

## 7. Logs

El servidor registra hora, nivel, request ID, IP y ruta. No debe registrar cuerpos JSON, cookies ni credenciales. Para una investigación, usa el `requestId` devuelto por la interfaz.

## 8. Criterio de servicio recuperado

- `check.py` termina correctamente;
- `/api/health` responde;
- el usuario inicia y cierra sesión;
- el censo carga;
- se puede crear un caso ficticio de prueba;
- el evento aparece en actividad;
- no se observan datos heredados.

## 9. Ensayo real I6 de respaldo y restauración — 2026-08-10

Se ejecutó `python scripts/backup_restore_drill.py` contra la base activa ficticia, sin modificarla:

1. `PRAGMA integrity_check` de origen: `ok`.
2. Se creó un respaldo consistente mediante la API `sqlite3.backup`.
3. Integridad del respaldo: `ok`; se inventariaron todas las tablas y conteos.
4. Se copió el respaldo a una base descartable y se corrompió deliberadamente su encabezado.
5. SQLite detectó la corrupción con `file is not a database`.
6. Se restauró una copia nueva desde el respaldo verificado.
7. Integridad restaurada: `ok`.
8. Inventario de tablas y conteos: idéntico al origen.
9. SHA-256 de respaldo y copia restaurada: idéntico.
10. Base activa modificada: `false`.

Resultado: **PASS**. Evidencia estructurada en `data/backup-restore-drill-20260810.json`. El ejercicio usa un directorio temporal y nunca corrompe `data/wardos.sqlite3`.

## 10. Controles de operación I6

- `python scripts/check_contrast.py` verifica razones WCAG de texto y foco en temas claro/oscuro.
- `python scripts/performance_scenario.py` crea una base temporal con 30 pacientes, 90 encuentros y 90 laboratorios y verifica umbrales de censo, resumen e impresión.
- La hoja de ronda requiere sesión válida, responde `Cache-Control: no-store` y declara versión/fecha/hora.
- Las métricas se almacenan localmente sin contenido clínico ni telemetría externa.

## 11. Operación segura de evidencia I7

- La biblioteca nace desactivada en cada equipo. El censo, las tareas, los encuentros, la evolución y la contingencia no dependen de ella.
- Activarla solo habilita una evaluación solicitada explícitamente por el usuario; no ejecuta evaluaciones en segundo plano.
- La ficha inicial de apendicitis está identificada como versión `0.3`, revisión `2026-08-09`, estado de comité `DRAFT` y hash SHA-256. No presentarla como guía validada.
- Si la evaluación informa `WITHHELD_MISSING_DATA`, no existe recomendación: completar o declarar los datos esenciales y volver a evaluar. No interpretar el vacío como normalidad.
- Una propuesta `PROPOSED` permanece fuera del plan humano y del SOAP. No crea, completa ni cierra pendientes.
- Los estados `VALIDATED`, `REJECTED` y `EXPIRED` están preparados como metadatos de biblioteca. No son aprobaciones operativas del caso ni crean un flujo de supervisión.
- Para desactivar la biblioteca, usar el control del panel. La acción queda auditada y no elimina evaluaciones previas.

### Comprobación posterior a actualización I7

1. Con el servidor detenido, conservar `data/wardos-pre-i7-20260810.sqlite3`.
2. Ejecutar `python scripts/check.py` y confirmar nueve migraciones e integridad `ok`.
3. Iniciar sesión y abrir un paciente ficticio.
4. Confirmar que el panel diga `DESACTIVADA` inicialmente y que el resto del espacio clínico funcione.
5. Activar la biblioteca, evaluar un caso con problema de apendicitis activo pero sin encuentro confirmado ni plan y comprobar `PROPUESTA RETENIDA`.
6. Verificar que la evaluación enumere los datos usados y ausentes y no muestre texto de recomendación.
7. Desactivar la biblioteca y confirmar que censo, pendientes y evolución continúan disponibles.

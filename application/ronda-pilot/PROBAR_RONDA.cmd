@echo off
setlocal
cd /d "%~dp0"

echo.
echo Comprobaciones de Ronda. Usa una base temporal y datos ficticios.
echo No toca tu censo habitual ni la base del piloto.
echo.

where py >nul 2>nul
if errorlevel 1 (
  echo Falta Python 3.12. Instalalo desde https://www.python.org/downloads/
  pause
  exit /b 1
)

py -3.12 --version >nul 2>nul
if errorlevel 1 (
  echo No se encontro Python 3.12 en este computador.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Falta Node.js, necesario solo para las pruebas de interfaz.
  echo Instalalo con:  winget install OpenJS.NodeJS.LTS
  echo Luego vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando la dependencia de pruebas fijada en package.json...
  call npm install
  if errorlevel 1 (
    echo No se pudo instalar la dependencia de pruebas.
    pause
    exit /b 1
  )
  echo.
)

echo [1/7] Compilando el codigo Python...
py -3.12 -m compileall -q src scripts tests
if errorlevel 1 goto fallo

rem Revision estatica: ruff encuentra errores reales antes de ejecutar nada, y bandit
rem revisa seguridad con otro criterio. Si faltan, este paso lo dice y sigue.
echo [2/7] Revision estatica y cobertura...
py -3.12 scripts\check_quality.py
if errorlevel 1 (
  if errorlevel 2 (
    echo    Herramientas de desarrollo no instaladas. Se continua sin esta revision.
  ) else (
    goto fallo
  )
)

echo [3/7] Pruebas internas...
py -3.12 -m unittest discover -s tests -q
if errorlevel 1 goto fallo

echo [4/7] Recorrido de navegador en escritorio y telefono...
py -3.12 scripts\browser_checks.py
if errorlevel 1 goto fallo

echo [5/7] Acceso directo local...
py -3.12 scripts\browser_checks.py --local-access
if errorlevel 1 goto fallo

rem Un dia completo de trabajo sobre una base vacia, todo por la interfaz. Encontro
rem defectos que ninguna prueba veia.
echo [6/7] Recorrido clinico completo...
py -3.12 scripts\clinical_walkthrough.py
if errorlevel 1 goto fallo

rem La hoja impresa se comprueba en un navegador real: durante semanas salio sin
rem ningun formato y ninguna prueba de texto podia verlo. Deja PNG y PDF en
rem data\print-preview\ para mirar el resultado.
echo [7/7] Hoja impresa...
py -3.12 scripts\print_preview.py
if errorlevel 1 goto fallo

echo.
echo Todas las comprobaciones pasaron.
echo Esto verifica recorridos del piloto con casos ficticios.
echo No valida decisiones clinicas ni habilita datos reales.
echo.
pause
endlocal
exit /b 0

:fallo
echo.
echo Alguna comprobacion fallo. El detalle esta arriba.
echo Los artefactos del navegador quedan en test-results\browser\.
echo.
pause
endlocal
exit /b 1

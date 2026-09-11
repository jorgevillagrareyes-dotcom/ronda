@echo off
setlocal
cd /d "%~dp0"

rem Base de demostracion limpia para la Ronda 1, separada de tu censo habitual.
rem Archivo:  data\piloto-ronda1.sqlite3
rem Puerto:   8043  (el censo habitual sigue en 8042)
rem Acceso:   con correo y contrasena; el acceso directo queda desactivado aqui.

rem WARDOS_ENV_FILE=none evita heredar .env, que es lo que reactivaba el acceso directo.
set "WARDOS_ENV_FILE=none"
set "WARDOS_DATABASE_PATH=%~dp0data\piloto-ronda1.sqlite3"
set "WARDOS_HOST=127.0.0.1"
set "WARDOS_PORT=8043"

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

echo.
echo ============================================================
echo   RONDA - PILOTO RONDA 1
echo   Base de demostracion limpia. Solo datos ficticios.
echo   http://127.0.0.1:8043/
echo ============================================================
echo.
echo Esta NO es tu base habitual: los pacientes que registres aqui
echo pertenecen solo al piloto de cuatro dias.
echo.
echo La primera vez veras la pantalla de crear acceso.
echo No cierres esta ventana mientras uses la aplicacion.
echo.

py -3.12 scripts\launch.py

rem Ctrl+C devuelve un codigo distinto de 1; solo un fallo real de arranque avisa.
if %ERRORLEVEL% EQU 1 (
  echo.
  echo Ronda no pudo iniciar el piloto. Ejecuta PROBAR_RONDA.cmd para diagnosticar.
  pause
)

endlocal

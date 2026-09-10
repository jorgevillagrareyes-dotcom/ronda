@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 (
  echo.
  echo WardOS necesita Python 3.12.
  echo Instala Python 3.12 desde https://www.python.org/downloads/
  echo y vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)

py -3.12 --version >nul 2>nul
if errorlevel 1 (
  echo.
  echo No se encontro Python 3.12 en este computador.
  echo Instala Python 3.12 y vuelve a intentar.
  echo.
  pause
  exit /b 1
)

echo.
echo Iniciando WardOS en modo de simulacion...
echo No cierres esta ventana mientras uses la aplicacion.
echo Para detener WardOS, vuelve aqui y presiona Ctrl+C.
echo.

py -3.12 scripts\launch.py

rem Ctrl+C devuelve un codigo distinto de 1; solo un fallo real de arranque
rem debe mostrar el aviso, para no alarmar al cerrar la aplicacion a proposito.
if %ERRORLEVEL% EQU 1 (
  echo.
  echo WardOS no pudo iniciarse. Revisa README.md o ejecuta PROBAR_WARDOS.cmd.
  pause
)

endlocal

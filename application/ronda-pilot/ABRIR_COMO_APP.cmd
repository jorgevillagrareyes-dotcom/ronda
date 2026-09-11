@echo off
setlocal
cd /d "%~dp0"

rem Abre Ronda como aplicacion: una ventana propia, sin pestanas ni barra de
rem direcciones y sin consola detras. Toda la logica vive en scripts\app.pyw,
rem que es tambien lo que ejecuta el acceso directo del escritorio: una sola
rem puerta de entrada, para que no se separen con el tiempo.

where pyw >nul 2>nul
if errorlevel 1 (
  echo.
  echo Ronda necesita Python 3.12.
  echo Instalalo desde https://www.python.org/downloads/ y vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)

start "" pyw -3.12 "%~dp0scripts\app.pyw"
endlocal
exit /b 0

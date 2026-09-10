@echo off
setlocal
cd /d "%~dp0"

rem Abre WardOS en una ventana sin barra de direcciones ni pestanas, como una
rem aplicacion de escritorio. No cambia el servidor: sigue siendo local y en loopback.

set "WARDOS_URL=http://127.0.0.1:8042/"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

if not exist "%EDGE%" (
  echo No se encontro Microsoft Edge en este computador.
  echo Abre WardOS manualmente en %WARDOS_URL%
  pause
  exit /b 1
)

rem Comprueba que el servidor este arriba antes de abrir la ventana.
py -3.12 -c "import urllib.request,sys; urllib.request.urlopen('%WARDOS_URL%', timeout=3)" >nul 2>nul
if errorlevel 1 (
  echo.
  echo WardOS no esta corriendo todavia. Iniciandolo...
  start "" "%~dp0INICIAR_WARDOS.cmd"
  echo Esperando a que responda...
  for /l %%i in (1,1,20) do (
    timeout /t 1 /nobreak >nul
    py -3.12 -c "import urllib.request,sys; urllib.request.urlopen('%WARDOS_URL%', timeout=2)" >nul 2>nul
    if not errorlevel 1 goto abrir
  )
  echo No respondio a tiempo. Revisa la ventana del servidor.
  pause
  exit /b 1
)

:abrir
start "" "%EDGE%" --app=%WARDOS_URL% --window-size=1440,960
endlocal
exit /b 0

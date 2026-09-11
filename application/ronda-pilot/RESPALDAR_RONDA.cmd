@echo off
setlocal
cd /d "%~dp0"

rem Deja una copia verificada de la base del piloto y comprueba que se puede
rem restaurar. Sin esto, el ensayo de respaldo solo demuestra que funcionaria:
rem no conserva ninguna copia.

set "DESTINO=%~1"
if "%DESTINO%"=="" set "DESTINO=%~dp0..\backups"

echo.
echo Respaldando la base de Ronda en:
echo   %DESTINO%
echo.

py -3.12 scripts\backup_restore_drill.py --out "%DESTINO%"
if errorlevel 1 (
  echo.
  echo El respaldo no se completo. El detalle esta arriba.
  pause
  exit /b 1
)

echo.
echo Copia verificada. Una copia en el mismo disco no es un respaldo:
echo arrastra el archivo a un pendrive, a otro disco o a tu nube.
echo.
pause
endlocal
exit /b 0

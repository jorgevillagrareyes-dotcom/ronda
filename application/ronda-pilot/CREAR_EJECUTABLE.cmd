@echo off
setlocal
cd /d "%~dp0"

echo.
echo Empaqueta Ronda como un ejecutable de Windows.
echo Quien lo reciba no necesita instalar Python ni nada mas.
echo.

where py >nul 2>nul
if errorlevel 1 (
  echo Falta Python 3.12. Instalalo desde https://www.python.org/downloads/
  pause
  exit /b 1
)

py -3.12 -c "import PyInstaller" >nul 2>nul
if errorlevel 1 (
  echo Instalando la herramienta de empaquetado...
  py -3.12 -m pip install --disable-pip-version-check pyinstaller
  if errorlevel 1 (
    echo No se pudo instalar PyInstaller.
    pause
    exit /b 1
  )
  echo.
)

py -3.12 scripts\build_executable.py
if errorlevel 1 goto fallo

echo.
echo El ejecutable quedo en la carpeta dist.
echo La base de datos se creara junto a el, en dist\data\wardos.sqlite3.
echo.
pause
endlocal
exit /b 0

:fallo
echo.
echo El empaquetado fallo. El detalle esta arriba.
echo.
pause
endlocal
exit /b 1

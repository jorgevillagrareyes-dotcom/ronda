@echo off
setlocal
set "RONDA_VAULT=C:\Users\jorge\Desktop\Ronda"
set "RONDA_APP=C:\Users\jorge\Desktop\Ronda\application\ronda-pilot"

where claude >nul 2>nul
if errorlevel 1 (
  echo Claude Code no esta instalado o no esta disponible en PATH.
  echo Consulta la guia: "%%RONDA_VAULT%%\📁 99. Lab\Claude\00 - Cómo conectar Claude a Ronda.md"
  pause
  exit /b 1
)

cd /d "%RONDA_VAULT%"
claude --permission-mode plan --add-dir "%RONDA_APP%"
endlocal

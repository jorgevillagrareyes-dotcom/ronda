@echo off
setlocal
set "WARDOS_VAULT=C:\Users\jorge\Documents\Codex\WardOS"
set "WARDOS_APP=C:\Users\jorge\Documents\Codex\WardOS\application\wardos-pilot"

where claude >nul 2>nul
if errorlevel 1 (
  echo Claude Code no esta instalado o no esta disponible en PATH.
  echo Consulta la guia: "%%WARDOS_VAULT%%\📁 99. Lab\Claude\00 - Cómo conectar Claude a WardOS.md"
  pause
  exit /b 1
)

cd /d "%WARDOS_VAULT%"
claude --permission-mode plan --add-dir "%WARDOS_APP%"
endlocal

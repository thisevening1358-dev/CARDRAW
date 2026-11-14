@echo off
chcp 65001 >nul
title CARDRAW - local server
rem The hero cards draw card art into WebGL, which browsers refuse for pages opened as files (file://).
rem Serving the folder over http://localhost makes the art same-origin, so it loads.
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python is not installed or not on PATH.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:5178/index.html"
echo CARDRAW is running at http://localhost:5178
echo Close this window to stop the server.
python -m http.server 5178
if errorlevel 1 pause

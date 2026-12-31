@echo off
title BoxSched Dispatch Server
cd /d "%~dp0"
echo Stopping any previous BoxSched server on port 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Starting BoxSched Dispatch Board on http://localhost:3000 ...
start "" "http://localhost:3000"
node server.js
pause

@echo off
setlocal

set PORT=34567
set STATUS=0

start "" /b cmd /c "npm run dev -- --hostname 127.0.0.1 --port %PORT%"
timeout /t 12 >nul
curl -sSf http://127.0.0.1:%PORT%/api/health || set STATUS=1

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%PORT%') do (
  taskkill /PID %%a /T /F >nul 2>&1
)

exit /b %STATUS%

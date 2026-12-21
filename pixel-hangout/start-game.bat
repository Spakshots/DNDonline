@echo off
cd /d "%~dp0"
set "PATH=%ProgramFiles%\nodejs;%PATH%"
where npm >nul 2>nul || (echo Node.js was not found. Install it from https://nodejs.org & pause & exit /b)
call npm install || (pause & exit /b)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
call npm start
pause

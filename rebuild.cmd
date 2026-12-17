@echo off
rem Journey of Light: check the texts in game_v2\content and rebuild dist\ (double-click this file)
cd /d "%~dp0build"
where node >nul 2>nul || (echo Node.js is needed: install the LTS version from https://nodejs.org then run this again. & pause & exit /b 1)
if not exist node_modules (echo Installing the build tools, once... & call npm install --no-audit --no-fund)
node build.js
echo.
pause

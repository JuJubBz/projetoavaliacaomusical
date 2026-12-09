@echo off
title RiffReview - Backend + Frontend
cd /d "%~dp0"

echo ==================================================
echo   Iniciando RiffReview (Backend Java + React)
echo ==================================================
echo.

REM Instala dependencias do frontend caso a pasta node_modules ainda nao exista
if not exist "node_modules" (
    echo [Frontend] Instalando dependencias com npm install...
    call npm install
    if errorlevel 1 (
        echo Erro ao instalar dependencias do frontend.
        pause
        exit /b 1
    )
)

echo [1/2] Iniciando Backend Spring Boot em http://localhost:8080 ...
start "RiffReview Backend (Java)" cmd /k "cd /d "%~dp0" && call mvnw.cmd spring-boot:run"

echo [2/2] Iniciando Frontend React (Vite) em http://localhost:5173 ...
start "RiffReview Frontend (React)" cmd /k "cd /d "%~dp0" && call npm run dev"

echo.
echo Ambos os servidores foram iniciados em janelas separadas!
echo - Frontend: http://localhost:5173
echo - Backend:  http://localhost:8080/api/avaliacoes
echo - Console H2: http://localhost:8080/h2-console
echo.
pause

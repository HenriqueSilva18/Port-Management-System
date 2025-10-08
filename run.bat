@echo off
echo ==========================================
echo   RUN PROJECT
echo ==========================================
echo.

:: Move to project folder
cd src\main

echo A executar o projeto...
dotnet run 
if %errorlevel% neq 0 (
    echo ❌ Erro ao executar o projeto!
    exit /b %errorlevel%
)
pause

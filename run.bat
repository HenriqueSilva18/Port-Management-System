@echo off
echo ==========================================
echo   RUN PROJECT
echo ==========================================
echo.

:: Move to project folder
cd src\main\WebApi

echo Executing the project...
dotnet run 
if %errorlevel% neq 0 (
    echo Error executing the project.
    exit /b %errorlevel%
)
pause

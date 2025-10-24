@echo off
echo ==========================================
echo   RUN PROJECT
echo ==========================================
echo.

:: Move to project folder
cd WebApi

echo Executing the project...
dotnet run /p:WarningLevel=0
if %errorlevel% neq 0 (
    echo Error executing the project.
    exit /b %errorlevel%
)
pause

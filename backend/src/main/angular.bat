@echo off
echo ==========================================
echo   RUN PROJECT
echo ==========================================
echo.

:: Move to project folder
cd ../../../frontend/webapp

echo Executing the project...
npm start
if %errorlevel% neq 0 (
    echo Error executing the project.
    exit /b %errorlevel%
)
pause

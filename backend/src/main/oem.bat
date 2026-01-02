@echo off
title OEM Backend Runner
echo ==========================================
echo   RUN OEM BACKEND
echo ==========================================
echo.

:: Use pushd for better path handling
pushd "..\..\..\oem_backend" || (
    echo Error: Could not find directory oem_backend
    pause
    exit /b 1
)

echo Building the project...
:: Use CALL to ensure control returns to this script
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Build failed. Aborting start.
    pause
    exit /b %errorlevel%
)

echo.
echo Executing the project...
call npm start
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Application crashed or stopped with an error.
    pause
    exit /b %errorlevel%
)

:: Return to original directory (optional, good practice)
popd
pause

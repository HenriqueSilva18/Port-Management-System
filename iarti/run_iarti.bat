@echo off
echo ============================================
echo    IARTI SERVER - DOCKER REDEPLOY SCRIPT
echo ============================================

echo.
echo [1] Stopping existing container (if running)...
docker stop iarti-server >nul 2>&1

echo [2] Removing old container...
docker rm iarti-server >nul 2>&1

echo.
echo [3] Building Docker image: iarti-server ...
docker build -t iarti-server .

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ ERROR: Docker build failed.
    pause
    exit /b 1
)

echo.
echo [4] Starting new container...
docker run -d -p 5050:5050 --name iarti-server iarti-server

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ ERROR: Failed to start container.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   ✅ IARTI Server is now running on port 5050
echo   URL: http://localhost:5050
echo   Swagger UI: http://localhost:5050/swagger
echo ============================================

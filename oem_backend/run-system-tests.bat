@echo off
echo Running OEM Backend System (Isolated) Tests...
echo.

set NODE_OPTIONS=--max-old-space-size=4096
call npx jest tests/system/isolated

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] System tests passed!
) else (
    echo.
    echo [FAILURE] System tests failed.
)
pause

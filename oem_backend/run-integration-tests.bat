@echo off
echo Running OEM Backend Integration Tests...
echo.

call npx jest tests/integration/api

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] Integration tests passed!
) else (
    echo.
    echo [FAILURE] Integration tests failed.
)
pause

@echo off
echo.
echo ========================================================
echo   Running OEM Backend Application (E2E) Tests
echo   Scope: Full Stack (Real DB + Real Dependencies)
echo ========================================================
echo.

:: Increase memory limit for Jest
set NODE_OPTIONS=--max-old-space-size=4096

:: Set Environment to Test (but we want Real DB, so we might override URI if needed)
:: For now, we rely on .env.test or similar, or just the default env but ensuring we are careful.
:: WARNING: This connects to the URI defined in your environment.
:: Ensure it's not production if you are running destructive tests (though cleanup is implemented).

echo Running tests in tests/e2e/operationPlan.e2e.test.ts...
call npx jest tests/e2e/operationPlan.e2e.test.ts --detectOpenHandles --forceExit

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] E2E tests passed!
) else (
    echo.
    echo [FAILURE] E2E tests failed.
)

pause

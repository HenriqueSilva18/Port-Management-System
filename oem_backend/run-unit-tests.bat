@echo off
echo Running OEM Backend Unit Tests...
echo.

:: Execute unit tests using npm script defined in package.json
call npm run test:unit

:: Check execution result
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] All unit tests passed!
) else (
    echo.
    echo [FAILURE] Some tests failed. Check the output above.
)

:: Pause to keep window open so user can read results
echo.
pause

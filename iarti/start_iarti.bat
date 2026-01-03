@echo off
REM ===========================================
REM IARTI Server Startup Script
REM Automatically finds SWI-Prolog installation
REM ===========================================

set "SWIPL_PATH="

REM Check common installation paths
if exist "C:\Program Files\swipl\bin\swipl.exe" (
    set "SWIPL_PATH=C:\Program Files\swipl\bin\swipl.exe"
    goto :found
)

if exist "C:\Program Files (x86)\swipl\bin\swipl.exe" (
    set "SWIPL_PATH=C:\Program Files (x86)\swipl\bin\swipl.exe"
    goto :found
)

REM Try PATH
where swipl >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set "SWIPL_PATH=swipl"
    goto :found
)

echo.
echo =====================================================
echo ERROR: SWI-Prolog not found!
echo.
echo Please install SWI-Prolog from:
echo   https://www.swi-prolog.org/Download.html
echo.
echo Expected locations:
echo   - C:\Program Files\swipl\bin\swipl.exe
echo   - C:\Program Files (x86)\swipl\bin\swipl.exe
echo =====================================================
exit /b 1

:found
echo Found SWI-Prolog at: %SWIPL_PATH%
echo Starting IARTI server on port 5000...
echo.

cd /d "%~dp0"
"%SWIPL_PATH%" -g "server(5000)" server.pl

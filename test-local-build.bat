@echo off
echo ==========================================
echo   LOCAL .NET BUILD & TEST VERIFICATION
echo ==========================================
echo.

:: Move to project folder
cd src\main\WebApi

:: Restore dependencies
echo [1/3] Restoring dependencies...
dotnet restore
if %errorlevel% neq 0 (
    echo Error restoring dependencies.
    exit /b %errorlevel%
)
echo Dependencies restored sucessfully.
echo.

:: Compile the project
echo [2/3] Compile the project in Release mode...
dotnet build --configuration Release --no-restore
if %errorlevel% neq 0 (
    echo Error compiling the project.
    exit /b %errorlevel%
)
echo Compilation sucessfull.
echo.

:: Execute tests
echo [3/3] Executing the tests.
dotnet test --configuration Release --no-build --verbosity normal
if %errorlevel% neq 0 (
    echo Tests failed.
    exit /b %errorlevel%
)
echo Every test has passed.
echo.

echo ==========================================
echo   Local build sucessfully completed.
echo ==========================================
pause

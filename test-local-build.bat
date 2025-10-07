@echo off
echo ==========================================
echo   LOCAL .NET BUILD & TEST VERIFICATION
echo ==========================================
echo.

:: Move to project folder
cd src\main

:: Restaurar dependências
echo [1/3] Restaurar dependências...
dotnet restore
if %errorlevel% neq 0 (
    echo ❌ Erro ao restaurar dependências!
    exit /b %errorlevel%
)
echo ✅ Dependências restauradas com sucesso.
echo.

:: Compilar o projeto
echo [2/3] Compilar o projeto em modo Release...
dotnet build --configuration Release --no-restore
if %errorlevel% neq 0 (
    echo ❌ Erro ao compilar o projeto!
    exit /b %errorlevel%
)
echo ✅ Compilação concluída com sucesso.
echo.

:: Executar testes
echo [3/3] Executar testes...
dotnet test --configuration Release --no-build --verbosity normal
if %errorlevel% neq 0 (
    echo ❌ Testes falharam!
    exit /b %errorlevel%
)
echo ✅ Todos os testes passaram com sucesso!
echo.

echo ==========================================
echo   ✔ Build local concluído sem erros!
echo ==========================================
pause

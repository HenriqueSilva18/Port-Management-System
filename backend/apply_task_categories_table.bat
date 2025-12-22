@echo off
echo Creating ComplementaryTaskCategories table...
cd /d "%~dp0src\main"
dotnet ef database update --project DataModel --startup-project WebApi
echo Done!
pause

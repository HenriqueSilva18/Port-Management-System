@echo off
echo ==========================================
echo   CREATE VISIT EXECUTIONS TABLE
echo ==========================================
echo.

mysql -h vsgate-s1.dei.isep.ipp.pt -P 10895 -u root -pfa6oiSaUAG8k < CREATE_VISIT_EXECUTIONS_TABLE.sql

if %errorlevel% neq 0 (
    echo Error creating table.
    pause
    exit /b %errorlevel%
)

echo Table created successfully!
pause

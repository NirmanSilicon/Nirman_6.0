
@echo off
title WattWise - Smart Industrial Energy Monitoring

cd /d "%~dp0"

echo ========================================
echo       WATTWISE ENERGY MONITORING
echo ========================================

echo Checking Python...

py -3.11 --version

if errorlevel 1 (
    echo Python 3.11 is required.
    echo Please install Python 3.11 first.
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo Creating virtual environment...
    py -3.11 -m venv .venv
)

echo Installing required packages...

".venv\Scripts\python.exe" -m pip install -r requirements.txt

if errorlevel 1 (
    echo Installation failed. Check your internet connection.
    pause
    exit /b 1
)

echo Starting WattWise...

".venv\Scripts\python.exe" -m streamlit run app.py

pause

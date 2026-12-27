@echo off
setlocal
title AETHER AI — Launcher

where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python is not installed or not on PATH.
    echo Please install Python 3.11+ from https://www.python.org/downloads/
    pause
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not on PATH.
    echo Please install Node.js LTS from https://nodejs.org/
    pause
    exit /b 1
)

python "%~dp0start.py"
pause

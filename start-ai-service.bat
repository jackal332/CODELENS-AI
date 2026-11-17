@echo off
REM AI Service Startup Script with Claude (Windows)

cd /d "%~dp0ai-service"

REM Check if Python is available
python3 --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python 3 is not installed
    exit /b 1
)

REM Create virtual environment if it doesn't exist
if not exist ".venv" (
    echo Creating Python virtual environment...
    python3 -m venv .venv
)

REM Activate virtual environment
call .venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install -q -r requirements.txt

REM Set environment variables for Claude
set AI_SERVICE_TOKEN=change-me-internal-shared-secret
set LLM_API_KEY=sk-...MrEA
set LLM_PROVIDER=anthropic
set LLM_MODEL=claude-3-5-sonnet-20241022

echo ================================================
echo Starting AI Code Review Service
echo ================================================
echo Provider: Claude (Anthropic)
echo Model: claude-3-5-sonnet-20241022
echo Service URL: http://localhost:8000
echo Health Check: curl http://localhost:8000/health
echo ================================================
echo.

REM Start the service
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

pause

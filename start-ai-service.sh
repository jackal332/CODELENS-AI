#!/bin/bash

# AI Service Startup Script with Claude

cd "$(dirname "$0")/ai-service"

# Check if Python is available
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed"
    exit 1
fi

# Create virtual environment if it doesn't exist
if [ ! -d ".venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv .venv
fi

# Activate virtual environment
source .venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -q -r requirements.txt

# Set environment variables for Claude
export AI_SERVICE_TOKEN="change-me-internal-shared-secret"
export LLM_API_KEY="${LLM_API_KEY:-sk-...MrEA}"  # Use your Anthropic API key
export LLM_PROVIDER="anthropic"
export LLM_MODEL="claude-3-5-sonnet-20241022"

echo "================================================"
echo "Starting AI Code Review Service"
echo "================================================"
echo "Provider: Claude (Anthropic)"
echo "Model: claude-3-5-sonnet-20241022"
echo "Service URL: http://localhost:8000"
echo "Health Check: curl http://localhost:8000/health"
echo "================================================"
echo ""

# Start the service
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

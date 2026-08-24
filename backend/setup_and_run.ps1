# NexusNOC Backend Setup & Run - PowerShell Version
# Run: .\setup_and_run.ps1

$ErrorActionPreference = "Stop"

Write-Host "========================================"
Write-Host "NexusNOC - Backend Setup"
Write-Host "========================================"
Write-Host ""

# [1/5] Check Python
Write-Host "[1/5] Checking Python installation..."
try {
    $pythonVersion = py --version 2>&1
    Write-Host "  ✓ $pythonVersion"
}
catch {
    Write-Host "  ✗ ERROR: Python not found"
    Write-Host "  Download from: https://www.python.org/downloads/"
    Read-Host "Press Enter to exit"
    exit 1
}

# [2/5] Create virtual environment
Write-Host ""
Write-Host "[2/5] Creating virtual environment..."
if (Test-Path "venv") {
    Write-Host "  ✓ Virtual environment already exists"
}
else {
    try {
        py -m venv venv
        Write-Host "  ✓ Virtual environment created"
    }
    catch {
        Write-Host "  ✗ ERROR: Failed to create virtual environment"
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# [3/5] Activate virtual environment
Write-Host ""
Write-Host "[3/5] Activating virtual environment..."
try {
    & ".\venv\Scripts\Activate.ps1"
    Write-Host "  ✓ Virtual environment activated"
}
catch {
    Write-Host "  ✗ ERROR: Failed to activate virtual environment"
    Write-Host "  Tip: If you get an ExecutionPolicy error, run:"
    Write-Host "       Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser"
    Read-Host "Press Enter to exit"
    exit 1
}

# [4/5] Install dependencies
Write-Host ""
Write-Host "[4/5] Installing dependencies..."
try {
    python -m pip install --upgrade pip --quiet
    Write-Host "  ✓ pip upgraded"
    
    pip install -r requirements.txt --quiet
    Write-Host "  ✓ Dependencies installed"
}
catch {
    Write-Host "  ✗ ERROR: Failed to install dependencies"
    Write-Host "  Error: $_"
    Read-Host "Press Enter to exit"
    exit 1
}

# [5/5] Start server
Write-Host ""
Write-Host "[5/5] Starting NexusNOC Backend..."
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Server running on http://localhost:8000" -ForegroundColor Green
Write-Host "✓ API Docs at http://localhost:8000/docs" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the server"
Write-Host ""

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

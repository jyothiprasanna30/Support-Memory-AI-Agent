# SupportMemory AI — Windows PowerShell Environment Setup
$ErrorActionPreference = "Stop"

Write-Host "=== Setting up SupportMemory AI ===" -ForegroundColor Cyan

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example — fill in your Neon DATABASE_URL, GROQ_API_KEY, and HINDSIGHT_API_KEY." -ForegroundColor Yellow
} else {
    Write-Host ".env already exists — keeping existing file." -ForegroundColor Green
}

Write-Host "Creating Python virtual environment (.venv)..." -ForegroundColor Cyan
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
npm install
Pop-Location

Write-Host "Setup complete! Next: fill in .env, then run .\scripts\init-db.ps1" -ForegroundColor Green

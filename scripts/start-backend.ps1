# Start SupportMemory AI FastAPI Backend
$ErrorActionPreference = "Stop"
$env:PYTHONPATH = "$PWD\backend"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

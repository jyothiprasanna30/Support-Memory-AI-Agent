# Initialize Neon PostgreSQL schema and load synthetic demo data
param(
    [switch]$SyncHindsight
)
$ErrorActionPreference = "Stop"
if ($SyncHindsight) {
    .\.venv\Scripts\python.exe database\seeds\seed_runner.py --sync-hindsight
} else {
    .\.venv\Scripts\python.exe database\seeds\seed_runner.py
}

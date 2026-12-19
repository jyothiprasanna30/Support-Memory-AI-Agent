# Start SupportMemory AI Next.js Frontend
$ErrorActionPreference = "Stop"
Push-Location frontend
if (Test-Path ".next") {
    Remove-Item -Recurse -Force ".next"
}
npm run dev
Pop-Location

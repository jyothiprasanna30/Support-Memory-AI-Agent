# Run automated pytest suite
$ErrorActionPreference = "Stop"
.\.venv\Scripts\python.exe -m pytest -v tests

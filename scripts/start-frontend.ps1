# Start Frontend Dashboard
Write-Host "Starting Nearby Scanner Frontend on http://localhost:5173..." -ForegroundColor Cyan
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $projectRoot "frontend")
npm run dev

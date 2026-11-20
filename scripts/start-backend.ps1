# Start Backend Server
Write-Host "Starting Nearby Scanner Backend on http://localhost:4000..." -ForegroundColor Cyan
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $projectRoot "backend")
npm run dev

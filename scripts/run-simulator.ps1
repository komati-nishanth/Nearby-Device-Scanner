# Run Traffic Simulator
Write-Host "Starting Realistic Traffic Simulator (12 devices, 5 pkts/sec)..." -ForegroundColor Cyan
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot
python tools\simulate_readings.py --devices 12 --rate 5

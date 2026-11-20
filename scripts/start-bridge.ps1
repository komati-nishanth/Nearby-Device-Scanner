# Start Serial Bridge
Write-Host "Starting ESP32 Serial Bridge..." -ForegroundColor Cyan
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $projectRoot "bridge")
python serial_bridge.py

# 1-Click Complete System Demo Launcher
# Spawns MongoDB, Backend, and Frontend in separate windows, then starts the Simulator
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "   Nearby Device Scanner - 1-Click Demo Launcher          " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

$projectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "1. Launching MongoDB in background window..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-File", (Join-Path $PSScriptRoot "start-mongodb.ps1")
Start-Sleep -Seconds 2

Write-Host "2. Launching Backend Server in background window..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-File", (Join-Path $PSScriptRoot "start-backend.ps1")
Start-Sleep -Seconds 2

Write-Host "3. Launching Frontend Dashboard in background window..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-File", (Join-Path $PSScriptRoot "start-frontend.ps1")
Start-Sleep -Seconds 2

Write-Host "`nAll services launched!" -ForegroundColor Green
Write-Host "Dashboard available at: http://localhost:5173" -ForegroundColor Cyan
Write-Host "Backend API available at: http://localhost:4000/api/health" -ForegroundColor Cyan
Write-Host "`nStarting Device Traffic Simulator in this window..." -ForegroundColor Yellow
Write-Host "(Press Ctrl+C to stop simulation)`n" -ForegroundColor Gray

& (Join-Path $PSScriptRoot "run-simulator.ps1")

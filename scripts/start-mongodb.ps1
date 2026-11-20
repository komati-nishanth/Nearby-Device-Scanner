# Start MongoDB for Nearby Scanner
Write-Host "Starting MongoDB database server on port 27017..." -ForegroundColor Cyan
$projectRoot = Split-Path -Parent $PSScriptRoot
$dataPath = Join-Path $projectRoot "data\db"

if (!(Test-Path -Path $dataPath)) {
    New-Item -ItemType Directory -Path $dataPath -Force | Out-Null
}

$mongod = "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe"
if (!(Test-Path -Path $mongod)) {
    $mongod = "mongod"
}

Write-Host "Using data directory: $dataPath" -ForegroundColor Gray
& $mongod --dbpath $dataPath

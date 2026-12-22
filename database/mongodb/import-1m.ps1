# Muat 1.000.000 dokumen harga simulasi ke MongoDB lokal.
# Pakai: .\import-1m.ps1
#        .\import-1m.ps1 -Mode mongoimport
param(
  [ValidateSet("insert", "mongoimport")]
  [string]$Mode = "insert"
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js tidak ada di PATH."
}

if (-not (Test-Path "node_modules/mongodb")) {
  npm install
}

$mongoHost = if ($env:MONGO_HOST) { $env:MONGO_HOST } else { "127.0.0.1" }
$mongoPort = if ($env:MONGO_PORT) { $env:MONGO_PORT } else { "27017" }
$uriArgs = @("--host", $mongoHost, "--port", $mongoPort)
if ($env:MONGO_URI) { $uriArgs = @("--uri", $env:MONGO_URI) }

node .\setup.js --reset @uriArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if ($Mode -eq "mongoimport") {
  if (-not (Get-Command mongoimport -ErrorAction SilentlyContinue)) {
    throw "mongoimport tidak ada di PATH. Pasang MongoDB Database Tools, atau jalankan tanpa -Mode."
  }
  if ($env:MONGO_URI) {
    node .\generate-1m.mjs --ndjson - | & mongoimport --uri $env:MONGO_URI --db hpn_monitor --collection harga_harian
  } else {
    node .\generate-1m.mjs --ndjson - | & mongoimport --host $mongoHost --port $mongoPort --db hpn_monitor --collection harga_harian
  }
} else {
  node .\generate-1m.mjs --insert @uriArgs
}

if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Selesai. Demo query: mongosh --quiet --host $mongoHost --port $mongoPort benchmark-queries.js"

param(
    [ValidateSet('PonMaplee', 'PutuSatria-hash', 'Buxzxyyy', 'ambakesava')]
    [string]$Member
)

$ErrorActionPreference = 'Stop'
$repo = 'PonMaplee/hpn-monitor'
$project = Split-Path -Parent $PSScriptRoot
Set-Location $project

if (-not $Member) {
    Write-Host 'Pilih nama kamu:'
    Write-Host '  1. PonMaplee (Mangdee)'
    Write-Host '  2. PutuSatria-hash (Satria)'
    Write-Host '  3. Buxzxyyy (Juli)'
    Write-Host '  4. ambakesava (Kesava)'
    $choice = Read-Host 'Ketik 1, 2, 3, atau 4'
    $Member = switch ($choice) {
        '1' { 'PonMaplee' }
        '2' { 'PutuSatria-hash' }
        '3' { 'Buxzxyyy' }
        '4' { 'ambakesava' }
        default { throw 'Pilihan tidak dikenal.' }
    }
}

Write-Host ''
Write-Host '1. Memeriksa Node dan npm' -ForegroundColor Cyan
try {
    node --version
    npm --version
} catch {
    throw 'Node atau npm tidak ditemukan. Pasang Node dulu, lalu jalankan lagi.'
}

Write-Host ''
Write-Host '2. Memeriksa GitHub CLI' -ForegroundColor Cyan
$auth = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
    throw 'GitHub CLI belum login. Jalankan: gh auth login'
}
Write-Host 'GitHub CLI siap.' -ForegroundColor Green

Write-Host ''
Write-Host '3. Memasang dependency' -ForegroundColor Cyan
npm install

Write-Host ''
Write-Host '4. Mencari tiket yang bisa dimulai' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'next-ticket.ps1') -Member $Member

Write-Host ''
Write-Host '5. Brief untuk AI kamu' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'ai-brief.ps1') -Member $Member
Write-Host "Repo: https://github.com/$repo" -ForegroundColor DarkGray
Write-Host 'Panduan lengkap: docs/team/START-HERE.md' -ForegroundColor DarkGray
Write-Host ''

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
Write-Host '4. Menyiapkan .env Supabase' -ForegroundColor Cyan
if (-not (Test-Path '.env')) {
    Copy-Item '.env.example' '.env'
    Write-Host '.env dibuat dari .env.example.' -ForegroundColor Green
}
$anonKey = (Get-Content '.env' | Where-Object { $_ -match '^VITE_SUPABASE_ANON_KEY=(.+)$' })
if ($anonKey) {
    Write-Host 'VITE_SUPABASE_ANON_KEY sudah terisi.' -ForegroundColor Green
} else {
    Write-Host 'VITE_SUPABASE_ANON_KEY masih kosong. Isi sendiri di file .env (jangan tempel ke chat AI):' -ForegroundColor Yellow
    Write-Host '  1. Terima undangan Supabase "HPN Team" di email.'
    Write-Host '  2. Buka https://supabase.com/dashboard/project/tgspcylmvtiemfgioywh/settings/api-keys'
    Write-Host '  3. Salin anon key (Legacy API Keys), tempel setelah VITE_SUPABASE_ANON_KEY= di .env'
    Write-Host '  Selama kosong, aplikasi memakai data contoh (src/mocks/harga.ts).' -ForegroundColor DarkGray
}

Write-Host ''
Write-Host '5. Mencari tiket yang bisa dimulai' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'next-ticket.ps1') -Member $Member

Write-Host ''
Write-Host '6. Brief untuk AI kamu' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'ai-brief.ps1') -Member $Member
Write-Host "Repo: https://github.com/$repo" -ForegroundColor DarkGray
Write-Host 'Panduan lengkap: docs/team/START-HERE.md' -ForegroundColor DarkGray
Write-Host ''

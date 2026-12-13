param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('PonMaplee', 'PutuSatria-hash', 'Buxzxyyy', 'ambakesava')]
    [string]$Member
)

$ErrorActionPreference = 'Stop'
$repo = 'PonMaplee/hpn-monitor'
$info = @{
    'PonMaplee'       = @{ Display = 'Mangdee'; Profile = 'docs/team/ponmaplee.md' }
    'PutuSatria-hash' = @{ Display = 'Satria';  Profile = 'docs/team/putusatria-hash.md' }
    'Buxzxyyy'        = @{ Display = 'Juli';    Profile = 'docs/team/buxzxyyy.md' }
    'ambakesava'      = @{ Display = 'Kesava';  Profile = 'docs/team/ambakesava.md' }
}[$Member]

gh auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw 'GitHub CLI belum login. Jalankan: gh auth login'
}

$raw = gh issue list -R $repo --state open --label ticket --limit 100 --json 'number,title,labels' | ConvertFrom-Json
$issues = @()
if ($raw) { $issues = @($raw | Where-Object { $_.title.StartsWith("[$Member]") }) }

$ready = @()
$waiting = @()
foreach ($issue in $issues) {
    $names = @($issue.labels.name)
    if ($names -contains 'in-progress') { continue }
    if ($names -contains 'ready' -and -not ($names -contains 'blocked')) {
        $ready += $issue
    }
    else {
        $waiting += $issue
    }
}

$ready = $ready | Sort-Object number
$waiting = $waiting | Sort-Object number

Write-Host ''
Write-Host "Brief AI untuk $($info.Display) (@$Member)" -ForegroundColor Cyan
Write-Host ''

if ($ready.Count -eq 0) {
    Write-Host 'Belum ada tiket yang siap dikerjakan.' -ForegroundColor Yellow
    foreach ($row in $waiting) {
        Write-Host "  #$($row.number) $($row.title): menunggu prasyarat (Depends-on)"
    }
    Write-Host ''
    Write-Host 'Jangan menulis kode. Tunggu tiket dibuka (ready) oleh admin/bot.' -ForegroundColor Yellow
    exit 0
}

$first = $ready | Select-Object -First 1
$clean = $first.title -replace '^\[[^\]]+\]\s*\d+/\d+\s*-\s*', ''
$slug = ($clean.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
$branch = "tiket-$($first.number)-$slug"

$style = switch ($Member) {
    'ambakesava' { 'Gunakan bahasa sederhana. Satu langkah per pesan. Beri perintah yang bisa di-copy, lalu tunggu hasilnya.' }
    'PonMaplee'  { 'Jelaskan ringkas dan teknis. Sebut trade-off kalau ada, lalu rekomendasikan satu.' }
    default      { 'Langsung ke teknis. Pisahkan logika murni ke src/lib/ dan tuntut unit test.' }
}

$prompt = @"
Kamu AI pendamping $($info.Display) di repo hpn-monitor (PonMaplee/hpn-monitor).

Sebelum coding, baca berurutan:
1. AGENTS.md
2. docs/team/START-HERE.md
3. docs/team/AI-GUIDE.md
4. $($info.Profile)
5. docs/CONTRACT.md dan docs/DATA-MODEL.md kalau tiket menyentuh data

Tiket aktif: #$($first.number) $($first.title)
Branch: $branch

Langkah:
1. Pastikan repo sudah di main dan sudah git pull.
2. Jalankan: .\scripts\check-ticket.ps1 $($first.number)
3. Baca body tiket di bawah dan file yang disebut di tiket.
4. Kalau hasil cek BELUM BOLEH DIMULAI, berhenti. Jangan menulis kode.
5. Kerjakan hanya tiket ini. Jangan mengubah file di luar area profil.
6. Satu tiket satu branch satu pull request. PR harus menulis: Closes #$($first.number)
7. Jangan push langsung ke main. Tunggu label review-passed lalu admin approve sebelum tiket berikutnya.

$style

Setelah kode jalan: jalankan npm run lint, npm test, dan npm run build, lalu bantu buat pull request.
"@

Write-Host $prompt -ForegroundColor Yellow
Write-Host ''
Write-Host "--- Body tiket #$($first.number) ---" -ForegroundColor DarkGray
gh issue view $first.Number -R $repo --json body --jq .body

if ($ready.Count -gt 1) {
    Write-Host ''
    Write-Host 'Tiket siap lainnya, jangan dikerjakan bersamaan:' -ForegroundColor DarkGray
    foreach ($row in ($ready | Select-Object -Skip 1)) {
        Write-Host "  #$($row.number) $($row.title)"
    }
}

if ($waiting.Count -gt 0) {
    Write-Host ''
    Write-Host 'Masih menunggu, jangan dikerjakan:' -ForegroundColor DarkGray
    foreach ($row in $waiting) {
        Write-Host "  #$($row.number) $($row.title): menunggu prasyarat (Depends-on)"
    }
}

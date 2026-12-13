param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('PonMaplee', 'PutuSatria-hash', 'Buxzxyyy', 'ambakesava')]
    [string]$Member
)

$ErrorActionPreference = 'Stop'
$repo = 'PonMaplee/hpn-monitor'
$display = @{
    'PonMaplee'        = 'Mangdee'
    'PutuSatria-hash'  = 'Satria'
    'Buxzxyyy'         = 'Juli'
    'ambakesava'       = 'Kesava'
}[$Member]

function Get-Slug([string]$title) {
    $clean = $title -replace '^\[[^\]]+\]\s*\d+/\d+\s*-\s*', ''
    $clean = $clean.ToLower() -replace '[^a-z0-9]+', '-'
    return $clean.Trim('-')
}

function Test-Mine([object]$issue) {
    return $issue.title.StartsWith("[$Member]")
}

function Test-Assigned([object]$issue) {
    $names = @($issue.assignees | ForEach-Object { $_.login })
    return $names -contains $Member
}

$raw = gh issue list -R $repo --state open --label ticket --limit 100 --json 'number,title,labels,assignees' | ConvertFrom-Json
$issues = @()
if ($raw) { $issues = @($raw | Where-Object { Test-Mine $_ }) }

Write-Host ''
Write-Host "Tiket untuk $display (@$Member)" -ForegroundColor Cyan
Write-Host ''

if ($issues.Count -eq 0) {
    Write-Host 'Tidak ada tiket terbuka untuk kamu.' -ForegroundColor Yellow
    exit 0
}

$inProgress = @()
$ready = @()
$waiting = @()

foreach ($issue in $issues) {
    $names = @($issue.labels.name)
    if ($names -contains 'in-progress') {
        $inProgress += $issue
    }
    elseif ($names -contains 'ready' -and -not ($names -contains 'blocked')) {
        $ready += $issue
    }
    else {
        $waiting += $issue
    }
}

$inProgress = $inProgress | Sort-Object number
$ready = $ready | Sort-Object number
$waiting = $waiting | Sort-Object number

if ($inProgress.Count -gt 0) {
    foreach ($row in $inProgress) {
        Write-Host "Sedang dikerjakan: #$($row.number) $($row.title)" -ForegroundColor Yellow
    }
    Write-Host 'Selesaikan dulu PR untuk tiket itu sebelum mulai tiket berikutnya.'
    Write-Host ''
}

if ($ready.Count -eq 0) {
    Write-Host 'Belum ada tiket yang bisa dimulai.' -ForegroundColor Yellow
    foreach ($row in $waiting) {
        Write-Host "  #$($row.number) $($row.title): menunggu prasyarat, cek dengan .\scripts\check-ticket.ps1 $($row.number)"
    }
    exit 0
}

Write-Host 'Tiket yang siap dikerjakan:' -ForegroundColor Green
foreach ($item in $ready) {
    Write-Host "  #$($item.number) $($item.title)"
    if (-not (Test-Assigned $item)) {
        Write-Host "    perhatian: belum di-assign ke kamu. Tunggu workflow Assign Tiket, atau minta admin." -ForegroundColor Yellow
    }
}

$first = $ready | Select-Object -First 1
$slug = Get-Slug $first.title
Write-Host ''
Write-Host 'Mulai dari yang ini:' -ForegroundColor Green
Write-Host "  #$($first.number) $($first.title)"
Write-Host ''
Write-Host 'Cek dulu dengan:' -ForegroundColor Cyan
Write-Host "  .\scripts\check-ticket.ps1 $($first.number)"
Write-Host ''
Write-Host 'Lalu buat branch:' -ForegroundColor Cyan
Write-Host "  git checkout -b tiket-$($first.number)-$slug"
Write-Host ''

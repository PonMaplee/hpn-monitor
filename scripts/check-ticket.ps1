param(
    [Parameter(Mandatory = $true)]
    [int]$Number
)

$ErrorActionPreference = 'Stop'
$repo = 'PonMaplee/hpn-monitor'

$issue = gh issue view $Number -R $repo --json 'number,title,state,labels,body' | ConvertFrom-Json

Write-Host ''
Write-Host "#$($issue.number) $($issue.title)"
Write-Host ''

if ($issue.state -ne 'OPEN') {
    Write-Host 'Tiket ini sudah ditutup.' -ForegroundColor Yellow
    exit 0
}

$labels = @($issue.labels.name)

# Ambil nilai baris setelah "### Depends-on". Bisa "#n" atau "-".
$depNumbers = @()
$lines = $issue.body -split "`n"
$found = $false
foreach ($line in $lines) {
    if ($found) {
        $trimmed = $line.Trim()
        if ($trimmed -ne '') {
            if ($trimmed -match '#(\d+)') {
                $depNumbers = [regex]::Matches($trimmed, '#(\d+)') | ForEach-Object { [int]$_.Groups[1].Value }
            }
            break
        }
    }
    if ($line -match 'Depends-on') { $found = $true }
}

$openDeps = @()
foreach ($dep in $depNumbers) {
    $depIssue = gh issue view $dep -R $repo --json 'number,state,title' | ConvertFrom-Json
    if ($depIssue.state -ne 'CLOSED') {
        $openDeps += $depIssue
    }
}

$blocked = $labels -contains 'blocked'
$ready = $labels -contains 'ready'

if ($openDeps.Count -gt 0) {
    Write-Host 'BELUM BOLEH DIMULAI' -ForegroundColor Red
    Write-Host 'Selesaikan tiket berikut lebih dulu:'
    foreach ($row in $openDeps) {
        Write-Host "  #$($row.number) $($row.title)" -ForegroundColor Yellow
    }
    exit 1
}

if ($blocked) {
    Write-Host 'BELUM BOLEH DIMULAI' -ForegroundColor Red
    Write-Host 'Label blocked masih terpasang. Tunggu admin/bot membuka tiket ini.'
    exit 1
}

if (-not $ready) {
    Write-Host 'BELUM BOLEH DIMULAI' -ForegroundColor Red
    Write-Host 'Label ready belum ada. Tiket belum boleh dikerjakan.'
    exit 1
}

Write-Host 'BOLEH DIMULAI' -ForegroundColor Green

$clean = $issue.title -replace '^\[[^\]]+\]\s*\d+/\d+\s*-\s*', ''
$slug = ($clean.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
Write-Host ''
Write-Host 'Buat branch dengan perintah ini:'
Write-Host "git checkout -b tiket-$Number-$slug" -ForegroundColor Cyan
Write-Host ''

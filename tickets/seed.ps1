<#
Membuat tiket dari tickets.json. Ketergantungan (lintas anggota) diambil dari field "depends".
  .\tickets\seed.ps1                buat semua issue (sekali saja, di repo kosong)
  .\tickets\seed.ps1 -AssignOnly    assign ulang issue ke pemiliknya (setelah member menerima undangan repo)
  .\tickets\seed.ps1 -SyncDepends   tulis ulang bagian "Depends-on" di issue yang sudah ada sesuai tickets.json
Status ready/blocked dihitung workflow "Buka Tiket" (.github/workflows/unblock-tickets.yml).
#>
param(
  [string]$Repo = 'PonMaplee/hpn-monitor',
  [switch]$AssignOnly,
  [switch]$SyncDepends
)

$ErrorActionPreference = 'Stop'
$data = Get-Content -Raw (Join-Path $PSScriptRoot 'tickets.json') | ConvertFrom-Json

function Assign-Issue($number, $login) {
  gh issue edit $number -R $Repo --add-assignee $login 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "#$number belum bisa di-assign ke $login (undangan repo belum diterima?). Jalankan lagi dengan -AssignOnly nanti."
  }
}

function Format-Depends($depends) {
  if (-not $depends -or $depends.Count -eq 0) { return '-' }
  return (($depends | ForEach-Object { "#$_" }) -join ', ')
}

function Build-Body($member, $ticket) {
  $checklist = ($ticket.acceptance + '`npm run lint`, `npm test`, `npm run build` lulus' | ForEach-Object { "- [ ] $_" }) -join "`n"
  return @(
    "**Member:** @$($member.login) ($($member.peran))", '',
    '### Tujuan', $ticket.tujuan, '',
    '### Acceptance checklist', $checklist, '',
    '### Depends-on', (Format-Depends $ticket.depends)
  ) -join "`n"
}

if ($AssignOnly) {
  $issues = gh issue list -R $Repo --label ticket --state open --limit 200 --json number,title,assignees | ConvertFrom-Json
  foreach ($i in $issues) {
    if ($i.title -match '^\[([^\]]+)\]' -and -not ($i.assignees.login -contains $Matches[1])) {
      Assign-Issue $i.number $Matches[1]
      Write-Host "#$($i.number) -> $($Matches[1])"
    }
  }
  return
}

if ($SyncDepends) {
  foreach ($m in $data.members) {
    foreach ($t in $m.tickets) {
      $tmp = New-TemporaryFile
      [System.IO.File]::WriteAllText($tmp, (Build-Body $m $t))
      gh issue edit $t.nomor -R $Repo --body-file $tmp | Out-Null
      Remove-Item $tmp
      Write-Host "#$($t.nomor) Depends-on: $(Format-Depends $t.depends)"
    }
  }
  return
}

foreach ($m in $data.members) {
  $total = $m.tickets.Count
  for ($idx = 0; $idx -lt $total; $idx++) {
    $t = $m.tickets[$idx]
    $title = "[$($m.login)] $($idx + 1)/$total - $($t.judul)"
    $status = if ($t.depends.Count -gt 0) { 'blocked' } else { 'ready' }
    $url = gh issue create -R $Repo --title $title --body (Build-Body $m $t) --label ticket --label $status
    $number = [int]($url -split '/')[-1]
    if ($number -ne $t.nomor) {
      Write-Warning "$title dibuat sebagai #$number, padahal tickets.json mencatat nomor $($t.nomor). Sesuaikan depends."
    }
    Assign-Issue $number $m.login
    Write-Host "$title -> #$number ($status)"
  }
}

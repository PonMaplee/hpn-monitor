<#
Membuat tiket berantai dari tickets.json.
  .\tickets\seed.ps1               buat semua issue (sekali saja)
  .\tickets\seed.ps1 -AssignOnly   assign ulang issue ke pemiliknya (setelah member menerima undangan repo)
#>
param(
  [string]$Repo = 'PonMaplee/hpn-monitor',
  [switch]$AssignOnly
)

$ErrorActionPreference = 'Stop'
$data = Get-Content -Raw (Join-Path $PSScriptRoot 'tickets.json') | ConvertFrom-Json

function Assign-Issue($number, $login) {
  gh issue edit $number -R $Repo --add-assignee $login 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "#$number belum bisa di-assign ke $login (undangan repo belum diterima?). Jalankan lagi dengan -AssignOnly nanti."
  }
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

foreach ($m in $data.members) {
  $prev = $null
  $total = $m.tickets.Count
  for ($idx = 0; $idx -lt $total; $idx++) {
    $t = $m.tickets[$idx]
    $title = "[$($m.login)] $($idx + 1)/$total - $($t.judul)"
    $depends = if ($prev) { "#$prev" } else { '-' }
    $status = if ($prev) { 'blocked' } else { 'ready' }
    $checklist = ($t.acceptance + '`npm run lint`, `npm test`, `npm run build` lulus' | ForEach-Object { "- [ ] $_" }) -join "`n"
    $body = @"
**Member:** @$($m.login) ($($m.peran))

### Tujuan
$($t.tujuan)

### Acceptance checklist
$checklist

### Depends-on
$depends
"@
    $url = gh issue create -R $Repo --title $title --body $body --label ticket --label $status
    $number = [int]($url -split '/')[-1]
    Assign-Issue $number $m.login
    Write-Host "$title -> #$number ($status)"
    $prev = $number
  }
}

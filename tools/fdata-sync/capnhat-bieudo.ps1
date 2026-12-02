# itchoichung - cap nhat bieu do gia tu fdata len GitHub
# Doc file EOD cua fdata (AmiBroker\EOD\stock\<MA>.dat), tao assets/data/<ma>.json,
# day len repo itchoichung/itchoichung bang 1 commit. Phien nao da day roi thi bo qua.
#   Chay thuong:      powershell -ExecutionPolicy Bypass -File capnhat-bieudo.ps1
#   Nhap token lan dau: powershell -ExecutionPolicy Bypass -File capnhat-bieudo.ps1 -Setup
param([switch]$Setup, [switch]$Force)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# ---- Cau hinh ----
$FDATA   = 'C:\Users\PC\Desktop\FDATA\AmiBroker\EOD\stock'
$FIDX    = 'C:\Users\PC\Desktop\FDATA\AmiBroker\EOD\index'
$OWNER   = 'itchoichung'
$REPO    = 'itchoichung'
$BRANCH  = 'main'
$BARS    = 500                     # so phien giu lai (~2 nam)
$HOME_DIR  = Join-Path $env:USERPROFILE '.itchoichung'
$TOKENFILE = Join-Path $HOME_DIR 'token.txt'
$STATEFILE = Join-Path $HOME_DIR 'da-day.txt'
$LOGFILE   = Join-Path $HOME_DIR 'nhat-ky.txt'
New-Item -ItemType Directory -Force -Path $HOME_DIR | Out-Null

function Log($m) { $l = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $m; Write-Host $l; Add-Content -Path $LOGFILE -Value $l -Encoding UTF8 }

if ($Setup) {
  $s = Read-Host 'Dan GitHub token (se duoc ma hoa, chi may nay doc duoc)' -AsSecureString
  ConvertFrom-SecureString $s | Set-Content -Path $TOKENFILE
  Log 'Da luu token.'
  exit 0
}
if (-not (Test-Path $TOKENFILE)) { Log 'Chua co token. Chay lai voi -Setup.'; exit 1 }
$sec = Get-Content $TOKENFILE | ConvertTo-SecureString
$TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
$GHHEAD = @{ Authorization = "Bearer $TOKEN"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'itchoichung-fdata' }
$API = "https://api.github.com/repos/$OWNER/$REPO"

function GH($method, $path, $body) {
  if ($body) {
    $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6 -Compress))
    return Invoke-RestMethod -Method $method -Uri "$API$path" -Headers $GHHEAD -Body $bytes -ContentType 'application/json; charset=utf-8'
  }
  return Invoke-RestMethod -Method $method -Uri "$API$path" -Headers $GHHEAD
}

# ---- Danh sach ma: lay tu repo (assets/data/symbols.txt) ----
try {
  $f = GH GET "/contents/assets/data/symbols.txt?ref=$BRANCH"
  $txt = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($f.content -replace '\s', '')))
  $SYMS = $txt -split '[\s,]+' | Where-Object { $_ -match '^[A-Za-z0-9]+$' } | ForEach-Object { $_.ToUpper() }
} catch { Log ('Khong doc duoc danh sach ma tren GitHub: ' + $_.Exception.Message); exit 1 }

# ---- Doc file .dat cua fdata ----
# Dau file 40 byte (so ban ghi o 4 byte dau). Moi ban ghi 40 byte:
# uint32 ngay YYYYMMDD, 4 byte trong, float mo, cao, thap, dong (nghin dong), float khoi luong, ...
function Read-Dat($path) {
  $b = [IO.File]::ReadAllBytes($path)
  $n = [BitConverter]::ToUInt32($b, 0)
  $max = [Math]::Floor(($b.Length - 40) / 40)
  if ($n -gt $max) { $n = $max }
  $start = [Math]::Max(0, $n - $BARS)
  $rows = New-Object System.Collections.Generic.List[string]
  $last = 0
  for ($i = $start; $i -lt $n; $i++) {
    $o = 40 + 40 * $i
    $d = [BitConverter]::ToUInt32($b, $o)
    if ($d -lt 19900101 -or $d -gt 21000101) { continue }
    $p = @(); foreach ($k in 0..3) { $p += [int]([Math]::Round([BitConverter]::ToSingle($b, $o + 8 + 4 * $k) * 100) * 10) }
    $v = [long][Math]::Round([BitConverter]::ToSingle($b, $o + 24))
    $ds = $d.ToString(); $iso = $ds.Substring(0,4) + '-' + $ds.Substring(4,2) + '-' + $ds.Substring(6,2)
    $rows.Add('["' + $iso + '",' + ($p -join ',') + ',' + $v + ']')
    $last = $d
  }
  return @{ last = $last; rows = $rows }
}

$state = @{}
if (Test-Path $STATEFILE) { Get-Content $STATEFILE | ForEach-Object { $a = $_ -split '='; if ($a.Count -eq 2) { $state[$a[0]] = [int]$a[1] } } }

$files = @(); $changed = @()
foreach ($s in $SYMS) {
  $path = Join-Path $FDATA "$s.dat"
  if (-not (Test-Path $path)) { Log "${s}: khong thay file $path"; continue }
  $r = Read-Dat $path
  if ($r.rows.Count -eq 0) { Log "${s}: file rong"; continue }
  if (-not $Force -and $state.ContainsKey($s) -and $state[$s] -ge $r.last) { continue }
  $ls = $r.last.ToString(); $asof = $ls.Substring(6,2) + '/' + $ls.Substring(4,2) + '/' + $ls.Substring(0,4)
  $json = '{"symbol":"' + $s + '","source":"fdata","asof":"' + $asof + '","adjusted":true,"bars":[' + ($r.rows -join ',') + ']}'
  $files += @{ path = "assets/data/$($s.ToLower()).json"; mode = '100644'; type = 'blob'; content = $json }
  $changed += $s; $state[$s] = $r.last
}

# ---- Chi so nganh (assets/data/nganh-codes.txt) -> assets/data/nganh.json ----
try {
  $f = GH GET "/contents/assets/data/nganh-codes.txt?ref=$BRANCH"
  $txt = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($f.content -replace '\s', '')))
  $CODES = $txt -split '[\s,]+' | Where-Object { $_ -match '^[A-Za-z0-9]+(=[A-Za-z0-9+]+)?$' }
} catch { $CODES = @(); Log ('Khong doc duoc danh sach chi so nganh: ' + $_.Exception.Message) }
$parts = @(); $ilast = 0
function Read-Close($path, $bars) {
  $b = [IO.File]::ReadAllBytes($path)
  $n = [BitConverter]::ToUInt32($b, 0); $max = [Math]::Floor(($b.Length - 40) / 40); if ($n -gt $max) { $n = $max }
  $hc = [ordered]@{}
  for ($i = [Math]::Max(0, $n - $bars); $i -lt $n; $i++) {
    $o = 40 + 40 * $i; $d = [BitConverter]::ToUInt32($b, $o)
    if ($d -ge 19900101 -and $d -le 21000101) { $hc[[string]$d] = [double][BitConverter]::ToSingle($b, $o + 20) }
  }
  return $hc
}
function IsoDate($ds) { return $ds.Substring(0,4) + '-' + $ds.Substring(4,2) + '-' + $ds.Substring(6,2) }
foreach ($c in $CODES) {
  if ($c -match '=') {
    # chi so tu tinh: binh quan deu % thay doi hang ngay cua cac ma (goc 100)
    $name, $mem = $c -split '=', 2; $px = @{}
    foreach ($m in ($mem -split '\+')) { $p = Join-Path $FDATA "$m.dat"; if (Test-Path $p) { $px[$m] = Read-Close $p 320 } else { Log "${m}: khong thay file cho chi so $name" } }
    if ($px.Count -eq 0) { continue }
    $all = @{}; foreach ($hx in $px.Values) { foreach ($k in $hx.Keys) { $all[$k] = 1 } }
    $days = @($all.Keys | Sort-Object); if ($days.Count -gt 300) { $days = $days[($days.Count - 300)..($days.Count - 1)] }
    $v = 100.0; $rows = New-Object System.Collections.Generic.List[string]
    $rows.Add('["' + (IsoDate $days[0]) + '",100]')
    for ($i = 1; $i -lt $days.Count; $i++) {
      $a = $days[$i - 1]; $z = $days[$i]; $sum = 0.0; $cnt = 0
      foreach ($hx in $px.Values) { if ($hx.Contains($a) -and $hx.Contains($z) -and $hx[$a] -gt 0) { $sum += $hx[$z] / $hx[$a] - 1; $cnt++ } }
      if ($cnt -gt 0) { $v = $v * (1 + $sum / $cnt) }
      $rows.Add('["' + (IsoDate $z) + '",' + [Math]::Round($v, 2).ToString([Globalization.CultureInfo]::InvariantCulture) + ']')
      if ([int]$z -gt $ilast) { $ilast = [int]$z }
    }
    $parts += ('"' + $name + '":[' + ($rows -join ',') + ']')
    continue
  }
  $path = Join-Path $FIDX "$c.dat"
  if (-not (Test-Path $path)) { Log "${c}: khong thay chi so nganh"; continue }
  $b = [IO.File]::ReadAllBytes($path)
  $n = [BitConverter]::ToUInt32($b, 0); $max = [Math]::Floor(($b.Length - 40) / 40); if ($n -gt $max) { $n = $max }
  $rows = New-Object System.Collections.Generic.List[string]
  for ($i = [Math]::Max(0, $n - 300); $i -lt $n; $i++) {
    $o = 40 + 40 * $i; $d = [BitConverter]::ToUInt32($b, $o)
    if ($d -lt 19900101 -or $d -gt 21000101) { continue }
    $v = [Math]::Round([BitConverter]::ToSingle($b, $o + 20), 2).ToString([Globalization.CultureInfo]::InvariantCulture)
    $ds = $d.ToString(); $rows.Add('["' + $ds.Substring(0,4) + '-' + $ds.Substring(4,2) + '-' + $ds.Substring(6,2) + '",' + $v + ']')
    if ($d -gt $ilast) { $ilast = $d }
  }
  $parts += ('"' + $c + '":[' + ($rows -join ',') + ']')
}
if ($parts.Count -gt 0 -and ($Force -or -not $state.ContainsKey('_NGANH') -or $state['_NGANH'] -lt $ilast)) {
  $ls = $ilast.ToString(); $iasof = $ls.Substring(6,2) + '/' + $ls.Substring(4,2) + '/' + $ls.Substring(0,4)
  $files += @{ path = 'assets/data/nganh.json'; mode = '100644'; type = 'blob'; content = ('{"source":"fdata","asof":"' + $iasof + '","series":{' + ($parts -join ',') + '}}') }
  $changed += 'chi so nganh'; $state['_NGANH'] = $ilast
  if (-not $asof) { $asof = $iasof }
}

if ($files.Count -eq 0) { Log 'Chua co phien moi tu fdata - bo qua.'; exit 0 }

# ---- Day len GitHub: 1 commit cho tat ca ma ----
try {
  $ref = GH GET "/git/ref/heads/$BRANCH"
  $head = $ref.object.sha
  $base = (GH GET "/git/commits/$head").tree.sha
  $tree = GH POST '/git/trees' @{ base_tree = $base; tree = $files }
  $msg = "Cap nhat gia tu fdata ($asof): " + ($changed -join ', ')
  $c = GH POST '/git/commits' @{ message = $msg; tree = $tree.sha; parents = @($head) }
  GH PATCH "/git/refs/heads/$BRANCH" @{ sha = $c.sha } | Out-Null
  $state.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" } | Set-Content -Path $STATEFILE
  Log ("Da day " + $changed.Count + " ma, phien " + $asof + ": " + ($changed -join ', '))
} catch {
  Log ('Loi khi day len GitHub: ' + $_.Exception.Message); exit 1
}

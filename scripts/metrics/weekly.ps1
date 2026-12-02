<#
  scripts/metrics/weekly.ps1 — 計測の週次の入口（2026-12-02・_QUEUE.md 153 行「計測の取得便その3」）

  PC の予約（register-weekly.ps1 が登録する「bess-net 計測 週次」・毎週水曜 9:30）が動かすのはこのファイルだけ。手で動かしてもよい:
    powershell.exe -NoProfile -File scripts\metrics\weekly.ps1

  することは 3 つ:
    1. リポの .env.local の KEY=VALUE の行だけを、この実行の中の環境変数として読み込む（値は画面にもログにも出さない・引用符は外す）。
    2. npx tsx scripts/metrics/fetch-search-metrics.ts --last-week --compare --query-contains=変電所 --accumulate を動かす
       （読むだけの API・出力と _累積 はリポの外の METRICS_OUT_DIR）。
    3. 画面の出力を <METRICS_OUT_DIR>\_log\<取得日 JST>.log に足していく（スクリプトは鍵を伏せて出すので、ログにも出ない）。
  失敗しても窓は出さない（ログと summary.json の errors に書くだけ）。終了コードはスクリプトのまま（0＝全部取れた・2＝取れなかったものがある）。
  ★このファイルは UTF-8（BOM つき）で保存する。BOM が無いと Windows PowerShell 5.1 が日本語を読み違える。
#>
$ErrorActionPreference = 'Continue'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location -LiteralPath $repo

# 1. .env.local（値は出さない）
$envFile = Join-Path $repo '.env.local'
$loaded = 0
if (Test-Path -LiteralPath $envFile) {
  foreach ($line in [System.IO.File]::ReadAllLines($envFile, [System.Text.Encoding]::UTF8)) {
    if ($line -match '^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
      $k = $Matches[1]
      $v = $Matches[2]
      if ($v.Length -ge 2 -and (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'")))) {
        $v = $v.Substring(1, $v.Length - 2)
      }
      [Environment]::SetEnvironmentVariable($k, $v, 'Process')
      $loaded++
    }
  }
}

# 3. ログの置き場所（スクリプトの既定と同じ）
$outBase = $env:METRICS_OUT_DIR
if ([string]::IsNullOrWhiteSpace($outBase)) {
  $outBase = Join-Path $env:USERPROFILE 'OneDrive\デスクトップ\AI2026\蓄電所ネット\02_計画・運営\計測_自動取得'
}
$jst = [DateTime]::UtcNow.AddHours(9)
$logDir = Join-Path $outBase '_log'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ($jst.ToString('yyyy-MM-dd') + '.log')
$utf8 = New-Object System.Text.UTF8Encoding $false
function Add-LogLine([string]$s) { [System.IO.File]::AppendAllText($log, $s + "`r`n", $utf8) }

Add-LogLine ('===== ' + $jst.ToString('yyyy-MM-dd HH:mm:ss') + ' JST 開始（weekly.ps1・リポ ' + $repo + '・.env.local の行 ' + $loaded + '）')

# 2. 取得（node の出力は UTF-8 で受け取る）
try { [Console]::OutputEncoding = $utf8 } catch { }
$code = 1
try {
  & npx.cmd tsx scripts/metrics/fetch-search-metrics.ts --last-week --compare --query-contains=変電所 --accumulate 2>&1 |
    ForEach-Object { Add-LogLine ([string]$_) }
  $code = $LASTEXITCODE
} catch {
  Add-LogLine ('★動かせなかった: ' + $_.Exception.Message)
}
Add-LogLine ('===== ' + [DateTime]::UtcNow.AddHours(9).ToString('yyyy-MM-dd HH:mm:ss') + ' JST 終了（終了コード ' + $code + '）')
exit $code

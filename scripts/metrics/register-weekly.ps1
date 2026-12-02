<#
  scripts/metrics/register-weekly.ps1 — 計測の週次の PC の予約を登録する（1 回だけ・2026-12-02・_QUEUE.md 153 行「計測の取得便その3」）

  Windows のタスク スケジューラに「bess-net 計測 週次」を 1 つ登録する:
    毎週 水曜 9:30・このユーザーで、ログオン中だけ動く（パスワードを保存しない）・
    予定の時刻に動けなかったら、次に PC が使えるようになったときに 1 回動く（StartWhenAvailable）・
    電池で動いていても動く・30 分で打ち切り・動かすのは同じフォルダの weekly.ps1 だけ。
  登録の前に、登録する中身を画面に出す。-ShowOnly なら出すだけで登録しない。
  同じ名前の予約が既にあれば、-Replace を付けたときだけ置き換える（付けなければ何もしないで止まる）。

  使い方（リポのフォルダで）:
    powershell.exe -NoProfile -File scripts\metrics\register-weekly.ps1 -ShowOnly   # 中身を見るだけ
    powershell.exe -NoProfile -File scripts\metrics\register-weekly.ps1             # 登録
  止める:   Disable-ScheduledTask -TaskName 'bess-net 計測 週次'
  消す:     Unregister-ScheduledTask -TaskName 'bess-net 計測 週次' -Confirm:$false
  ★このファイルは UTF-8（BOM つき）で保存する。BOM が無いと Windows PowerShell 5.1 が日本語の名前を読み違える。
#>
param([switch]$ShowOnly, [switch]$Replace)
$ErrorActionPreference = 'Stop'

$name = 'bess-net 計測 週次'
$weekly = (Resolve-Path (Join-Path $PSScriptRoot 'weekly.ps1')).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$user = "$env:USERDOMAIN\$env:USERNAME"
$psexe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$argLine = '-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $weekly + '"'

# 始まりの日時は「次の水曜 9:30」（過ぎた時刻を始まりにすると、登録した直後に「動けなかった分」として動くことがあるため）
$now = Get-Date
$start = $now.Date.AddHours(9).AddMinutes(30)
while ($start.DayOfWeek -ne [DayOfWeek]::Wednesday -or $start -le $now) { $start = $start.AddDays(1) }

$action = New-ScheduledTaskAction -Execute $psexe -Argument $argLine -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 -DaysOfWeek Wednesday -At $start
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -MultipleInstances IgnoreNew
$desc = 'bess-net の計測（サーチコンソール・GA4・Bing を読むだけの API で取って、リポの外の _累積 に貯める）。scripts/metrics/weekly.ps1 を動かす。2026-12-02 登録（_QUEUE.md 153 行）。'

Write-Output '----- 登録する中身 -----'
Write-Output ('名前:         ' + $name)
Write-Output ('いつ:         毎週 水曜 9:30（最初は ' + $start.ToString('yyyy-MM-dd HH:mm') + '）')
Write-Output ('だれで:       ' + $user + '（ログオン中だけ・パスワードを保存しない・権限は通常）')
Write-Output ('動かすもの:   ' + $psexe + ' ' + $argLine)
Write-Output ('作業フォルダ: ' + $repo)
Write-Output '条件:         予定の時刻に動けなかったら次に使えるときに 1 回（StartWhenAvailable）・電池でも動く・電池に替わっても止めない・30 分で打ち切り・動いている間は重ねて動かさない'
Write-Output ('説明:         ' + $desc)
Write-Output '------------------------'

if ($ShowOnly) { Write-Output '（-ShowOnly のため登録していない）'; exit 0 }

$existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if ($existing -and -not $Replace) {
  Write-Output ('同じ名前の予約が既にある（状態 ' + $existing.State + '）。置き換えるときは -Replace を付けて動かす。何もしないで止める。')
  exit 1
}
if ($existing) {
  Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description $desc -Force | Out-Null
} else {
  Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description $desc | Out-Null
}

$t = Get-ScheduledTask -TaskName $name
$i = Get-ScheduledTaskInfo -TaskName $name
Write-Output ('登録した: ' + $t.TaskPath + $t.TaskName + '・状態 ' + $t.State + '・次の予定 ' + $i.NextRunTime.ToString('yyyy-MM-dd HH:mm'))

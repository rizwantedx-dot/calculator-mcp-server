param([ValidateRange(1,90)][int]$Days=7)
$ErrorActionPreference='Stop'
$keyPath=Join-Path $env:LOCALAPPDATA 'CalculatorMCP/report-key.xml'
$key=([pscredential]::new('report',(Import-Clixml -LiteralPath $keyPath))).GetNetworkCredential().Password
$report=Invoke-RestMethod "https://calculatormcp.store/reports/usage?days=$Days" -Headers @{Authorization="Bearer $key"} -MaximumRedirection 0
Write-Output "Daily counts since $($report.since) UTC"
$report.calls|Format-Table day,channel,client,version,tool,status,calls -AutoSize
$report.clicks|Format-Table day,page,event,label,device,hits -AutoSize

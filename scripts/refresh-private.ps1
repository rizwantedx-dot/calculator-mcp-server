$ErrorActionPreference='Stop'
$log=Join-Path $PSScriptRoot 'refresh.log'
$failed=$false
try { & "$PSScriptRoot/dashboard.ps1" -Days 30 }
catch { Add-Content $log "$(Get-Date -Format o) Dashboard refresh failed";$failed=$true }
try {
 $result=& "$env:ProgramFiles/nodejs/node.exe" "$PSScriptRoot/indexnow.mjs"
 if($LASTEXITCODE -ne 0){throw 'IndexNow failed'}
 if($result -notmatch '^Already checked'){Add-Content $log "$(Get-Date -Format o) $result"}
} catch { Add-Content $log "$(Get-Date -Format o) IndexNow check failed";$failed=$true }
if($failed){exit 1}

# Run from a fixed local directory alongside the official Hostinger CLI.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$domain = 'calculatormcp.store'
$api = 'https://api.github.com/repos/rizwantedx-dot/calculator-mcp-server'
$cli = Join-Path $PSScriptRoot 'hostinger.exe'
$log = Join-Path $PSScriptRoot 'deployment.log'
$state = Join-Path $PSScriptRoot 'deployed.txt'
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'Never'
function Write-DeployLog($message) {
  Add-Content -LiteralPath $log -Value "$(Get-Date -Format o) $message"
}
function Get-ProjectData($path) {
  Invoke-RestMethod -Uri "$api/$path" -Headers $headers -TimeoutSec 35
}
$step = 'GitHub authentication'
try {
  $credential = "protocol=https`nhost=github.com`nusername=rizwantedx-dot`n`n" | & "$env:ProgramFiles\Git\cmd\git.exe" credential fill
  $token = ($credential -match '^password=') -replace '^password=', ''
  if (!$token) {throw 'Sign in to GitHub Desktop'}
  $headers = @{Authorization="Bearer $token";Accept='application/vnd.github+json'}
  $step = 'reading main'
  $sha = (Get-ProjectData 'git/ref/heads/main').object.sha
  if ($sha -notmatch '^[a-f0-9]{40}$') {throw 'Invalid revision'}
  if ((Test-Path $state) -and ((Get-Content $state -Raw).Trim() -eq $sha)) {exit 0}
  $step = 'checking build'
  $run = (Get-ProjectData "actions/workflows/check.yml/runs?branch=main&head_sha=$sha").workflow_runs |
    Where-Object { $_.head_sha -eq $sha -and $_.head_repository.full_name -eq 'rizwantedx-dot/calculator-mcp-server' -and $_.event -in @('push','workflow_dispatch') } | Select-Object -First 1
  if (!$run -or $run.conclusion -ne 'success') {
    Write-DeployLog "Skipped $sha, check $($run.status) $($run.conclusion)"
    exit 0
  }
  $step = 'checking artifact'
  $artifact = (Get-ProjectData "actions/runs/$($run.id)/artifacts").artifacts | Where-Object { $_.name -eq "calculator-mcp-$sha" -and !$_.expired } | Select-Object -First 1
  if (!$artifact -or $artifact.digest -notmatch '^sha256:[a-f0-9]{64}$') {throw 'Missing artifact'}
  $folder = Join-Path $PSScriptRoot ([guid]::NewGuid().ToString())
  New-Item -ItemType Directory -Path $folder | Out-Null
  $bundle = Join-Path $folder 'bundle.zip'
  $app = Join-Path $folder 'app'
  $step = 'downloading artifact'
  Invoke-WebRequest -UseBasicParsing -Uri "$api/actions/artifacts/$($artifact.id)/zip" -Headers $headers -OutFile $bundle -TimeoutSec 60
  if ("sha256:$((Get-FileHash $bundle -Algorithm SHA256).Hash)" -ne $artifact.digest) {throw 'Checksum mismatch'}
  $step = 'verifying package'
  Expand-Archive -LiteralPath $bundle -DestinationPath (Join-Path $folder 'release')
  Expand-Archive -LiteralPath (Join-Path $folder 'release\Calculator-MCP-Hostinger.zip') -DestinationPath $app
  if ((Get-Content (Join-Path $app 'public\revision.json') -Raw | ConvertFrom-Json).revision -ne $sha) {throw 'Revision mismatch'}
  if ((Get-ProjectData 'git/ref/heads/main').object.sha -ne $sha) {Write-DeployLog "Superseded $sha"; exit 0}
  $headers=$null
  $credential=$null
  $token=$null
  $step = 'Hostinger build'
  Write-DeployLog "Uploading $sha from run $($run.id)"
  Push-Location $app
  try {
    # Windows PowerShell treats CLI progress on stderr as an error when streams merge.
    $ErrorActionPreference = "Continue"
    $result = & $cli up . --source upload --type nodejs --domain $domain --app-type express --entry-file server.js --node-version 24 --package-manager npm --build-script build --message "GitHub main $sha" --yes --no-input 2> (Join-Path $folder "progress.log")
    $ErrorActionPreference = "Stop"
    if ($LASTEXITCODE) {throw 'Build failed'}
  } finally {Pop-Location}
  $step = 'checking live revision and health'
  for ($i=0;$i -lt 12;$i++) {
    try {
      $revision = Invoke-RestMethod "https://$domain/revision.json?v=$sha" -TimeoutSec 12
      $health = Invoke-RestMethod "https://$domain/health" -TimeoutSec 12
      if ($revision.revision -eq $sha -and $health.status -eq 'ok') {
        Set-Content -LiteralPath $state -Value $sha -Encoding ascii
        Write-DeployLog "Verified $sha at https://$domain"
        exit 0
      }
    } catch {}
    Start-Sleep -Seconds 5
  }
  throw 'Verification failed'
} catch {
  Write-DeployLog "Failed during $step at line $($_.InvocationInfo.ScriptLineNumber)"
  exit 1
} finally {
  if ($folder -and (Test-Path -LiteralPath $folder)) {
    $path = (Resolve-Path -LiteralPath $folder).Path
    if ((Split-Path $path -Parent) -eq $PSScriptRoot -and (Split-Path $path -Leaf) -match '^[a-f0-9-]{36}$') {
      Remove-Item -LiteralPath $path -Recurse -Force
    }
  }
}

param([switch]$TestAlert)
$ErrorActionPreference = 'Stop'
$root=Join-Path $env:LOCALAPPDATA 'CalculatorMCP'
$state=Join-Path $root 'uptime.json'
$recipient='hello@calculatormcp.store'
function Send-CalculatorStatus([string]$subject,[string]$body){
 $credential=Import-Clixml -LiteralPath (Join-Path $root 'hello-mailbox.xml')
 if($credential.UserName -ne $recipient){throw 'Unexpected monitor account'}
 $mail=[System.Net.Mail.MailMessage]::new($recipient,$recipient,"Calculator MCP - $subject",$body)
 $smtp=[System.Net.Mail.SmtpClient]::new('smtp.hostinger.com',587)
 try{
  $smtp.EnableSsl=$true
  $smtp.Timeout=20000
  $smtp.Credentials=$credential.GetNetworkCredential()
  $smtp.Send($mail)
 }finally{$mail.Dispose();$smtp.Dispose()}
}
$checks=@()
try{
 $health=Invoke-RestMethod -Uri 'https://calculatormcp.store/health' -TimeoutSec 15 -MaximumRedirection 0
 if($health.status -ne 'ok'){throw 'Unhealthy'}
}catch{$checks+='health'}
try{
 $body='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"calculator-uptime","version":"1.0"}}}'
 $mcp=Invoke-RestMethod -Uri 'https://calculatormcp.store/mcp' -Method Post -ContentType 'application/json' -Headers @{Accept='application/json, text/event-stream'} -Body $body -TimeoutSec 15 -MaximumRedirection 0
 if($mcp.result.serverInfo.name -ne 'calculator-mcp' -or !$mcp.result.protocolVersion -or $null -eq $mcp.result.capabilities.tools){throw 'Initialization failed'}
}catch{$checks+='initialize'}
$previous=if(Test-Path -LiteralPath $state){(Get-Content -Raw -LiteralPath $state|ConvertFrom-Json).status}else{'ok'}
$status=if($checks.Count){'failed '+($checks -join ', ')}else{'ok'}
$checked=[DateTime]::UtcNow.ToString('o')
$message="https://calculatormcp.store/ at $checked UTC. Health and MCP initialize status = $status."
if($TestAlert){Send-CalculatorStatus 'Monitor test' $message}
if($status -ne $previous){
 $subject=if($status -eq 'ok'){'Recovered'}else{'Service check failed'}
 Send-CalculatorStatus $subject $message
}
@{status=$status;checked=$checked}|ConvertTo-Json|Set-Content -LiteralPath $state -Encoding utf8
if($status -ne 'ok'){throw $message}

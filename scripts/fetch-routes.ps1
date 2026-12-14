param([Parameter(Mandatory)][string]$OutputDir)
$ErrorActionPreference='Stop'
$base='https://www.boatshippingcostcalculator.org'
$index=(Invoke-WebRequest "$base/shipping/routes/" -TimeoutSec 30).Content
$index+=" "+(Invoke-WebRequest "$base/" -TimeoutSec 30).Content
$routes=@([regex]::Matches($index,'href="/shipping/from-([a-z-]+-to-[a-z-]+)/"') | ForEach-Object {$_.Groups[1].Value} | Sort-Object -Unique)
if($routes.Count -lt 210 -or $routes.Count -gt 600){throw "Unexpected route index count $($routes.Count)"}
New-Item -ItemType Directory -Force $OutputDir | Out-Null
$routes | Set-Content (Join-Path $OutputDir 'routes.txt')
$routes | ForEach-Object -ThrottleLimit 3 -Parallel {
 $ErrorActionPreference='Stop'
 $slug=$_
 $file=Join-Path $using:OutputDir "$slug.html"
 if(!(Test-Path $file)){
   $url="$using:base/shipping/from-$slug/"
   $html=(Invoke-WebRequest $url -TimeoutSec 25 -MaximumRetryCount 2 -RetryIntervalSec 4).Content
   if($html -notmatch '18 ft bass / fishing boat'){throw "Missing table on $slug"}
   [IO.File]::WriteAllText($file,$html)
   Start-Sleep -Milliseconds 350
 }
}
Write-Output "Source pages collected for $($routes.Count) published routes."

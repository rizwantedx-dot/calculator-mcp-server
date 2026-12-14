param([Parameter(Mandatory)][string]$OutputDir)
$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Force $OutputDir | Out-Null
$urls=@{
  'oh.txt'='https://tax.ohio.gov/business/sales-and-use-tax/sales-and-use-tax'
  'metro.txt'='https://squarefootpricecalculator.com/'
  'zip.txt'='https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt'
  'ky.pdf'='https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf'
  'md.pdf'='https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf'
}
foreach($key in $urls.Keys){
 Invoke-WebRequest $urls[$key] -OutFile (Join-Path $OutputDir $key) -TimeoutSec 45 -MaximumRetryCount 2
}
$index=Get-Content (Join-Path $OutputDir 'oh.txt') -Raw
$quarter=[int][math]::Ceiling((Get-Date).Month/3)
$year=(Get-Date).Year
foreach($i in 0,1){
 $id="q$quarter-$year"
 if($index -match "by-county-$id\x22"){
   Invoke-WebRequest "https://tax.ohio.gov/business/sales-and-use-tax/rate-tables/by-county-$id" -OutFile (Join-Path $OutputDir "$id.txt") -TimeoutSec 45 -MaximumRetryCount 2
 }
 $quarter++
 if($quarter -gt 4){$quarter=1;$year++}
}
& "$PSScriptRoot/fetch-routes.ps1" -OutputDir $OutputDir

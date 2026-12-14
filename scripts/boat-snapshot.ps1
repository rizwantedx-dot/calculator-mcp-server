$ErrorActionPreference='Stop'
$routes='miami-fl-to-tampa-fl','new-york-ny-to-fort-lauderdale-fl','annapolis-md-to-newport-ri','chicago-il-to-galveston-tx','orlando-fl-to-houston-tx','seattle-wa-to-fort-lauderdale-fl','san-diego-ca-to-los-angeles-ca','miami-fl-to-new-york-ny','chicago-il-to-tampa-fl','miami-fl-to-fort-lauderdale-fl','seattle-wa-to-los-angeles-ca','miami-fl-to-houston-tx'
$results=foreach($route in $routes){
 $url="https://www.boatshippingcostcalculator.org/shipping/from-$route/"
 $t=(Invoke-WebRequest $url -TimeoutSec 15).Content -replace '<script[\s\S]*?</script>','' -replace '<[^>]*>',' ' -replace '\s+',' '
 if($t -notmatch 'About ([0-9,]+) road miles'){throw $route}
 $miles=[int]($Matches[1].Replace(',',''))
 $i=$t.IndexOf('18 ft bass / fishing boat')
 if($i -lt 0){throw $route}
 $prices=[regex]::Matches($t.Substring($i,440),'\$([0-9,]+)')|Select-Object -First 16|ForEach-Object {[int]$_.Groups[1].Value.Replace(',','')}
 if($prices.Count -ne 16){throw $route}
 [ordered]@{route=$route;miles=$miles;prices=$prices}
}
$results | ConvertTo-Json -Depth 4 | Set-Content src/data/boats.json

param([ValidateRange(1,90)][int]$Days=30)
$ErrorActionPreference='Stop'
$keyPath=Join-Path $env:LOCALAPPDATA 'CalculatorMCP/report-key.xml'
$key=([pscredential]::new('report',(Import-Clixml -LiteralPath $keyPath))).GetNetworkCredential().Password
$report=Invoke-RestMethod "https://calculatormcp.store/reports/usage?days=$Days" -Headers @{Authorization="Bearer $key"} -MaximumRedirection 0 -TimeoutSec 25
function Chart($rows,$field,$metric){
 if(!$rows){return '<p>No activity yet</p>'}
 $groups=$rows|Group-Object -Property $field|ForEach-Object {
 [pscustomobject]@{label=$_.Name;total=($_.Group|Measure-Object -Property $metric -Sum).Sum}
 }
 $max=($groups|Measure-Object total -Maximum).Maximum
 $sort=if($field -eq 'day'){'label'}else{'total'}
 foreach($item in ($groups|Sort-Object $sort -Descending|Select-Object -First 30)){
 $label=[Net.WebUtility]::HtmlEncode($item.label)
 $count=$item.total
 $width=[math]::Ceiling(100*$count/$max)
 "<div class='bar'><span>$label</span><i style='width:$width%'></i><strong>$count</strong></div>"
 }
}
$mcp=@($report.calls|Where-Object channel -eq mcp)
$other=@($mcp|Where-Object client -notmatch '^(deployment-check|calculator-agent-audit|FaceabotProbe|unknown)$')
$ok=@($other|Where-Object status -eq success)
$errors=@($report.calls|Where-Object status -ne success)
$setup=@($report.clicks|Where-Object event -match '^(client_selected|install_click|copy_url|copy_config|server_test|server_ready|server_error)$')
function Grid($rows,$fields){
 if(!$rows){return '<p>No activity recorded.</p>'}
 ($rows|Select-Object -Property $fields|ConvertTo-Html -Fragment) -join ""
}
$views=@($report.clicks|Where-Object event -eq page_view)
$actions=@($report.clicks|Where-Object event -ne page_view)
$files=([xml](Invoke-WebRequest https://calculatormcp.store/sitemap.xml -UseBasicParsing).Content).urlset.url.loc
$links=foreach($link in $files){if($link -match '^https://calculatormcp\.store/[a-z0-9/-]*$'){"<li><a href='$link'>$link</a></li>"}}
@"
<!doctype html><html lang=en><meta charset=utf-8><meta http-equiv=refresh content=300><meta name=viewport content="width=device-width, initial-scale=1"><title>Calculator MCP | Private usage</title>
<style>body{background:#f6f7fc;color:#192341;font:15px/1.5 system-ui;margin:4% auto;padding:0 3%;max-width:1100px}a,b{color:#5943b2}h1{letter-spacing:-1px;font-size:34px;margin:4px 0}h2{font-size:19px;margin:28px 0 10px}table{border-collapse:collapse;background:white;width:100%;font-variant-numeric:tabular-nums}td,th{padding:10px 14px;text-align:left;border-bottom:1px solid #e5e6ef}th{color:#635995;text-transform:uppercase;font-size:12px}tr:hover{background:#f2f0ff}details{margin:24px 0}summary{cursor:pointer;font-weight:600}p{color:#515b76}.charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px;margin-top:20px}.charts section{background:white;border-radius:16px;padding:20px}.charts h2{margin-top:0}.bar{display:grid;grid-template-columns:45% 1fr 12%;align-items:center;gap:1%;font-size:14px;margin:7px 0;overflow-wrap:anywhere}.bar i{height:8px;border-radius:8px;background:#6854d9}.bar strong{text-align:right}</style>
<b>CALCULATOR MCP &nbsp; / &nbsp; PRIVATE SNAPSHOT</b><h1>Usage and website activity</h1>
Since $($report.since) UTC · Generated $([datetime]::UtcNow.ToString('yyyy-MM-dd HH:mm')) UTC · <a href="https://analytics.google.com/analytics/web/?authuser=1#/a154917131p544246025/realtime/overview">GA4 Realtime</a>
<div class=charts>
<section><h2>Successful MCP calls by named client</h2>$(Chart $ok client calls)<p>Excludes known checks, FaceabotProbe and unknown clients. Counts may include other bots.</p></section>
<section><h2>Tools used successfully by these clients</h2>$(Chart $ok tool calls)</section>
<section><h2>Daily MCP calls</h2>$(Chart $mcp day calls)</section>
<section><h2>MCP calls by client</h2>$(Chart $mcp client calls)</section>
<section><h2>Calculator attempts across MCP and REST</h2>$(Chart $report.calls tool calls)</section>
<section><h2>Unsuccessful calls by calculator</h2>$(Chart $errors tool calls)</section>
<section><h2>Setup actions</h2>$(Chart $setup event hits)</section>
<section><h2>Page views</h2>$(Chart $views page hits)</section>
</div><p>Counts include tests and automated traffic. Setup actions and tool calls are measured independently. Each chart shows up to 30 rows.</p>
<h2>Calculator calls by AI client</h2>
$(Grid $report.calls @('day','client','version','channel','tool','status','calls'))
<p>Client names are self-reported. Probe traffic may be automated.</p>
<h2>Clicks and reading activity</h2>
$(Grid $actions @('day','page','event','label','device','hits'))
<p>Client selections show setup interest. An install click alone cannot confirm a connection.</p>
<h2>Page views</h2>
$(Grid $views @('day','page','device','hits'))
<details><summary>Search indexing checklist · $($files.Count) sitemap URLs</summary><p><a href="https://search.google.com/search-console?resource_id=https%3A%2F%2Fcalculatormcp.store%2F">Google Search Console</a> · <a href="https://www.bing.com/webmasters/home?siteUrl=https%3A%2F%2Fcalculatormcp.store%2F">Bing Webmaster Tools</a></p><ol>$links</ol></details></html>
"@|Set-Content -Encoding utf8 "$env:LOCALAPPDATA/CalculatorMCP/usage.tmp"
Move-Item -LiteralPath "$env:LOCALAPPDATA/CalculatorMCP/usage.tmp" -Destination "$env:LOCALAPPDATA/CalculatorMCP/usage.html" -Force

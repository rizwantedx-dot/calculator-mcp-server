# Calculator MCP data and model boundaries

Snapshot reviewed December 14, 2026. The developer preview does not fetch data during a calculation. Treat snapshot dates as collection dates unless an underlying period is given.

| Tool | Basis and limits |
|---|---|
| Ohio forward and reverse | [Ohio Department of Taxation](https://tax.ohio.gov/business/sales-and-use-tax/rate-tables/by-county-q4-2026) Q4 2026 sales table, 88 counties and five transit exceptions. The [state bulletin](https://tax.ohio.gov/business/sales-and-use-tax/sales-and-use-tax) reports no county changes for Q1 2027. ZIP estimates use the [2020 Census ZCTA to county land overlaps](https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt). ZIP areas are approximations. Verify the actual address before payment. General taxable purchases only. Decimal rounding per transaction. |
| Maryland | [Comptroller](https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf) graduated state and local schedules, [payroll allowances](https://help.nfc.usda.gov/bulletins/2026/1783003892.htm) and [FAMLI timing](https://paidleave.maryland.gov/about-the-program/frequently-asked-questions/contributions/). Annualized approximation with the payroll deduction and requested exemptions. No 2027 calculations. |
| Kentucky | [2026 formula](https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf). Requires confirmed flat combined occupational rate. No location lookup, caps or local credits. |
| Both paychecks | [2026 federal brackets](https://www.irs.gov/instructions/i1040c), [standard deductions](https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers), [payroll taxes](https://www.irs.gov/instructions/i1040sh). One job, annualized gross up to $200,000, regular wages, no credits, no overtime premium, optional traditional retirement deferral. The calculation approximates take-home and does not reproduce a W-4 withholding engine. Equal period averages can differ by cents. |
| Boat freight | [Published route tables](https://www.boatshippingcostcalculator.org/shipping/routes/). 211 directed routes, four fixed boat profiles and two seasons. Prices in each route array follow 18 ft bass, 24 ft center console, 30 ft sailboat, 40 ft cruiser. Each group holds October–March low/high then April–September low/high. No interpolation or live quotes. |
| Price per square foot | [Portfolio benchmarks](https://www.squarefootpricecalculator.com/) for 52 metro median listing prices in the latest verified source month. Unknown areas retain arithmetic only. |
| Lease vs buy | [Portfolio reference](https://leasevsbuycarcalculator.com/). Fixed-rate amortization, level monthly payments, principal balance and resale equity. No discount rate or embedded taxes. |
| Debt yield and blended rate | [Debt yield](https://debtyieldcalculation.com/) uses annual NOI divided by balance. [Blended rate](https://blendedratecalculator.net/) uses balance-weighted rates and simple annual interest. |
| Roof | [Roof calculator](https://roofsquarefootagecalculator.com/). Single uniform pitch with overhangs already in dimensions. Default 6/12, 10% waste, three bundles per square. Round up once after waste. |

## Automatic updates

[GitHub Actions](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/refresh.yml) checks public source tables on Mondays and Thursdays at 05:23 UTC and supports manual runs from main. The release uses checked-in data. A running installation needs a redeploy or rebuild to pick up a new commit.

- Ohio quarters require a published table or an explicit state no-change statement for that quarter. The baseline file ohio.json is a schema and change guard. Actual rates come from periods.json.
- Census ZIP coverage uses land intersections only. Of 1,233 areas, 464 overlap multiple Ohio counties. Supply the confirmed county and transit district when prompted. This dataset does not cover every postal code or distinguish individual addresses.
- For 2026 payroll the updater reads Kentucky's standard deduction and tax rate and 22 Maryland flat local rates. The graduated counties, state rules, FICA and federal brackets require separate review. A changed PDF structure blocks the update. Do not roll forward payroll years without testing the new rules.
- Boat prices and monthly metro listing benchmarks are rechecked. After 21 days without validation, route estimates stop and optional metro comparisons drop out. Metro data also expires after 100 days from its reference month. See [current freshness](src/data/freshness.json).
- Failed parsing, suspicious price changes or test failures prevent publishing. Inspect the failed Actions step before retrying. Never bypass the validation gates to renew a date.

To reproduce, use Node 24, PowerShell 7 and Python 3.12 with pypdf 6.14.2. Run npm ci, then run the following in PowerShell from the repository root. Always use a new directory for a fresh download.

```powershell
$folder = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
./scripts/fetch-data.ps1 -OutputDir $folder
python scripts/refresh.py $folder
npm test
```

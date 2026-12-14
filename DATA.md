# Calculator MCP Server data and model boundaries

Snapshot reviewed December 14, 2026. The developer preview does not fetch data during a calculation. Treat snapshot dates as collection dates unless an underlying period is given.

| Tool | Basis and limits |
|---|---|
| Ohio forward and reverse | [Ohio Department of Taxation](https://tax.ohio.gov/business/sales-and-use-tax/rate-tables/by-county-q4-2026) Q4 2026 sales table, 88 counties and five transit exceptions. Confirm the actual jurisdiction. No city or ZIP inference. General taxable purchases only. Decimal rounding per transaction. |
| Maryland | [Comptroller](https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf) graduated state and local schedules, [payroll allowances](https://help.nfc.usda.gov/bulletins/2026/1783003892.htm) and [FAMLI timing](https://paidleave.maryland.gov/about-the-program/frequently-asked-questions/contributions/). Annualized approximation with the payroll deduction and requested exemptions. No 2027 calculations. |
| Kentucky | [2026 formula](https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf). Requires confirmed flat combined occupational rate. No location lookup, caps or local credits. |
| Both paychecks | [2026 federal brackets](https://www.irs.gov/instructions/i1040c), [standard deductions](https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers), [payroll taxes](https://www.irs.gov/instructions/i1040sh). One job, annualized gross up to $200,000, regular wages, no credits, no overtime premium, optional traditional retirement deferral. The calculation approximates take-home and does not reproduce a W-4 withholding engine. Equal period averages can differ by cents. |
| Boat freight | [Published route tables](https://www.boatshippingcostcalculator.org/shipping/routes/). 12 directed routes, four fixed boat profiles and two seasons. Prices in each route array follow 18 ft bass, 24 ft center console, 30 ft sailboat, 40 ft cruiser. Each group holds October–March low/high then April–September low/high. No interpolation or live quotes. |
| Price per square foot | [Portfolio benchmarks](https://www.squarefootpricecalculator.com/) for 52 metro median listing prices in November 2026. Unknown areas retain arithmetic only. |
| Lease vs buy | [Portfolio reference](https://leasevsbuycarcalculator.com/). Fixed-rate amortization, level monthly payments, principal balance and resale equity. No discount rate or embedded taxes. |
| Debt yield and blended rate | [Debt yield](https://debtyieldcalculation.com/) uses annual NOI divided by balance. [Blended rate](https://blendedratecalculator.net/) uses balance-weighted rates and simple annual interest. |
| Roof | [Roof calculator](https://roofsquarefootagecalculator.com/). Single uniform pitch with overhangs already in dimensions. Default 6/12, 10% waste, three bundles per square. Round up once after waste. |

## Refresh checklist

Before January 1, 2027, refresh route tables and benchmarks, check new Ohio effective periods and independently review updated payroll tables. Unsupported current periods fail or omit optional benchmarks. Explicit historical tax dates still work. Retest boundary dates in Eastern time. Do not extend dates without verifying data.

Use scripts/boat-snapshot.ps1 only in a review branch. It writes a candidate snapshot in place. Check row ordering, profile dimensions, dates, samples and rights before accepting any update. Compare each new rate file against the official schedule and add tests for changed rows. The current public pages can change after this snapshot. Assign an owner before release.


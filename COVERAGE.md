# Calculator coverage

Reviewed 14 December 2026 for v0.6.0. The MCP handles common calculations. Use the original forms for other scenarios. The directory and method pages link to the corresponding sites.

| Calculator | MCP support | What still needs the website or separate verification |
| --- | --- | --- |
| Ohio sales tax | Unit price × quantity, total seller discount, taxable shipping, ZIP or county and purchase date | Item exemptions, special tax treatment and exact address checks |
| Ohio reverse tax | One fully taxable receipt at one rate. The site link selects reverse mode. | Mixed receipts and exempt items |
| Maryland paycheck | Regular wages, filing status, allowances, county, retirement, extra withholding and post-tax amounts | Multiple jobs, credits, itemized benefits, W-4 variations and year-to-date reconciliation |
| Kentucky paycheck | Regular wages, retirement, confirmed occupational rate and additional deductions | Local jurisdiction lookup, local caps and credits |
| Lease vs buy | Quoted monthly lease, down payments, loan, residual, mileage and separate acquisition and disposition fees | Deriving a quote from money factor, trade-in, incentives or tax treatment |
| Boat shipping | 211 published directional routes, two seasons and four carrier-trailer profiles. Exact matching dimensions prompt profile confirmation. | Interactive routing, custom marinas, permits and nonstandard dimensions |
| Roof area | Uniform pitch, rectangular dimensions, optional uniform overhang on four sides, waste and bundles | Complex geometry, roof profile visualization and different overhangs by edge |
| Property price | Square feet or square meters, total or unit price, optional US metro comparison | Rental comparisons, lot sizing and other currencies |
| Debt yield | Yield, target-yield loan cap, LTV, monthly amortization and annual debt service coverage | Binding limits across lender-specific constraints |
| Blended rate | Weighted balances, proposed rate, annual simple interest difference and optional fixed monthly refinance payment | Existing loan term schedules, closing costs and lifetime savings |

## How links work

The app adds a campaign tag and the tool name to calculator links. Ohio reverse tax uses the original site's reverse-mode parameter. Boat estimates link to the published route page. Other forms open without personal values. No account numbers, wage amounts or loan balances are placed in referral links.

## Verification

The review used source definitions for Ohio, Maryland, Kentucky, lease vs buy, debt yield and blended rate, plus public forms for boat shipping, roofing and property pricing. The [tool table](README.md#tool-directory) links to each site. A source review cannot establish that every deployed revision produces identical results.

The [MCP examples](test/examples.test.ts) check supported outputs and rejection of conflicting inputs. The [browser tests](scripts/browser.mjs) cover search, categories, app selection, example prompts and local calculations. Cross-site result comparisons remain open. Before claiming full parity, compare the same inputs, date, units, fees, rounding and output against each deployed form.

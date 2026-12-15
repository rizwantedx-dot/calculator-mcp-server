# Calculator MCP for agents

Connect to `https://calculatormcp.store/mcp` with Streamable HTTP and no API key. Each call sends fields to a public remote service. Review the [privacy notice](https://calculatormcp.store/privacy) before connecting. Never send account numbers, names, transcripts or addresses.

| Environment | Start here |
| --- | --- |
| Codex | `codex mcp add calculator-mcp --url https://calculatormcp.store/mcp` |
| Claude Code | `claude mcp add --transport http calculator-mcp https://calculatormcp.store/mcp` |
| Agents with skills | [Routing instructions](calculator-mcp/skills/calculator-mcp/SKILL.md) |
| Custom runtime | [Small index](https://calculatormcp.store/agents/tools.json) → [one tool](https://calculatormcp.store/agents/tools/debt_yield.json) |
| REST | [OpenAPI](https://calculatormcp.store/openapi.json) · [Full catalog](https://calculatormcp.store/agents.json) |

## Python and JavaScript

Copy one file from `clients` next to your code. No dependencies or credentials are required. Both clients use the live REST API and a 15-second timeout. The `tools()` function returns the full schema catalog.

```python
from calculator import calculate

quote = calculate("debt_yield", {"net_operating_income": 120000, "loan_amount": 1500000})
print(quote["summary"], quote["citation"]["url"])
```

```js
import { calculate } from "./calculator.mjs"
const quote = await calculate("debt_yield", { net_operating_income: 120000, loan_amount: 1500000 })
console.log(quote.summary, quote.citation.url)
```

Expect 8% in both cases. Catch `CalculatorError` for HTTP failures. Ask for the missing input on a 400 response. Honor Retry-After on a 429. Avoid automatic retries on invalid input.

## Automation templates

Import [n8n](automation/n8n.json) as a workflow or [Make](automation/make.json) as a blueprint in a test scenario. Review the HTTP action before running once. The fixed example is safe for testing. Replace both sample values with mapped numeric fields before enabling any trigger. Read `result.debt_yield_percent` and `citation.url` from the JSON response. The request payloads have been checked locally. Hosted editor imports are unverified.

## Plugin review

Run `python scripts/package-agents.py` from the repository root. The platform archives in `dist` contain a remote MCP configuration, a manifest and the routing skill. Download [review archives](https://github.com/rizwantedx-dot/calculator-mcp-server/releases/tag/v0.7.1). Directory approval is separate.

| Test prompt | Expected behavior |
| --- | --- |
| Add Ohio tax to $250 in Franklin County on November 1, 2026. | `ohio_sales_tax` returns $270 total. |
| Extract Ohio tax from $108 paid in Franklin County on November 1, 2026. | `ohio_sales_tax_reverse` returns $100 before tax. |
| Estimate my Maryland paycheck in Baltimore. | Ask about city versus county and missing pay details. |
| Price my Claude subscription. | Explain that the calculator covers API tokens only. |
| Estimate my California paycheck. | Explain that the state is unsupported. |

Run `npm test` and `node scripts/check-agents.mjs` to verify schema discovery, fixed numeric regressions, transport parity, ambiguity handling and method links. These are deterministic checks. Evaluate actual tool selection in each host with the prompts above.

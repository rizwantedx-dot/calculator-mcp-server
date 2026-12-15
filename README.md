# Calculator MCP

[Agent integrations](integrations/) · [Compact tool index](https://calculatormcp.store/agents/tools.json) · [Automation templates](integrations/automation/)

[![Glama connector](https://img.shields.io/badge/Glama-Calculator_MCP-5641ba)](https://glama.ai/mcp/connectors/io.github.rizwantedx-dot/calculator-mcp-server)
[![MIT License](https://img.shields.io/badge/code-MIT-196b56)](LICENSE)

[![Build and tests](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/check.yml/badge.svg)](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/check.yml)
[![Data refresh](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/refresh.yml/badge.svg)](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/refresh.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-355a47)
![Read-only tools](https://img.shields.io/badge/13_tools-read--only-5938cc)

**Thirteen calculators for AI assistants, available through one MCP server.** Calculate take-home pay, compare loans or estimate shipping costs. Get a result with a breakdown, assumptions and a link to the method.

[Connect your assistant](https://calculatormcp.store/#connect) · [Tool directory](#tool-directory) · [Local setup](#local-setup) · [Troubleshooting](#troubleshooting) · [Server health](https://calculatormcp.store/health)

## For agents and developers

[Agent guide](https://calculatormcp.store/agents/) · [Tool schemas and calls](https://calculatormcp.store/agents.json) · [Text index](https://calculatormcp.store/llms.txt) · [Guides and research](https://calculatormcp.store/blog/)

The [Node.js example](public/agent-example.js) discovers the tool, calculates debt yield, checks the result and prints the method citation. From this repository with dependencies installed, run `node public/agent-example.js`. Pass an alternate MCP URL as the first argument for local testing.

Use `tools/list` for live discovery. The JSON catalog is a convenience for planning before connecting. Each example contains a complete JSON-RPC message for use after initialization. Read `isError` before consuming `structuredContent`. Preserve requested units, source dates and estimates.

## Quick start

Choose **Streamable HTTP**, name the server **Calculator MCP** and select **No authentication**. Copy this endpoint into your client. No API key or local installation is required.

```text
https://calculatormcp.store/mcp
```

| Open setup | Connect | Verify |
| --- | --- | --- |
| [ChatGPT ↗](https://calculatormcp.store/#connect-chatgpt) | Open [Plugins](https://chatgpt.com/plugins) → + → Add custom MCP server | Select the app in a chat |
| [Claude ↗](https://calculatormcp.store/#connect-claude) | Customize → Connectors → Add → Custom → Web | Enable the connector in a chat |
| [Codex ↗](https://calculatormcp.store/#connect-codex) | Run the command below | Run `codex mcp list` |
| [Claude Code ↗](https://calculatormcp.store/#connect-claude-code) | Run the command below | Open `/mcp` |
| [Antigravity ↗](https://calculatormcp.store/#connect-antigravity) | Merge the server entry into your MCP configuration | Reload the server list |
| [VS Code ↗](https://calculatormcp.store/#connect-vs-code) | Choose Install in VS Code or copy the JSON | Review the server trust prompt |
| [Cursor ↗](https://calculatormcp.store/#connect-cursor) | Choose Install in Cursor or copy the JSON | Enable the server in MCP settings |

<details>
<summary><strong>Terminal commands for Codex and Claude Code</strong></summary>

**Codex**

```sh
codex mcp add calculator-mcp --url https://calculatormcp.store/mcp
```

**Claude Code**

```sh
claude mcp add --transport http calculator-mcp https://calculatormcp.store/mcp
```

</details>

<details>
<summary><strong>Manual configuration for editors</strong></summary>

Merge the entry for `calculator-mcp` into your existing configuration. Keep any other servers in place.

**Antigravity**

```json
{
  "mcpServers": {
    "calculator-mcp": {
      "serverUrl": "https://calculatormcp.store/mcp"
    }
  }
}
```

**VS Code**

```json
{
  "servers": {
    "calculator-mcp": {
      "type": "http",
      "url": "https://calculatormcp.store/mcp"
    }
  }
}
```

**Cursor**

```json
{
  "mcpServers": {
    "calculator-mcp": {
      "url": "https://calculatormcp.store/mcp"
    }
  }
}
```

</details>

Hosted calculations send inputs to the server. Use [local setup](#local-setup) to run the tools on your computer.

[![Calculator MCP setup with ChatGPT selected and the server URL ready to copy](docs/setup.png)](https://calculatormcp.store/#connect)

### Try a calculation

> Use Calculator MCP to check debt yield for $120,000 in annual net operating income and a $1.5 million loan. How much could I borrow at a 10% target yield?

**Expected result** — 8% debt yield. At a 10% target, the maximum loan based on yield alone is $1.2 million. The tool divides annual income by the loan amount for the first answer and by 0.10 for the second.

[Check the formula](https://calculatormcp.store/tools/debt-yield) · [Try another example](https://calculatormcp.store/#library)

## Tool directory

Choose **Open calculator** for the original web form, **AI prompt** for an editable example in your chat, or **Method** for the formula and sources. Select a tool name to read its method or use the last column to open the full web form.

| Tool | What you can ask | Full calculator |
| --- | --- | --- |
| [`ohio_sales_tax`](https://calculatormcp.store/tools/ohio-sales-tax) | Add tax after quantity, discount and taxable shipping | [Ohio sales tax](https://ohiosalestaxcalculator.com/) |
| [`ohio_sales_tax_reverse`](https://calculatormcp.store/tools/ohio-sales-tax-reverse) | Extract the tax included in a receipt | [Reverse tax](https://ohiosalestaxcalculator.com/?mode=reverse) |
| [`west_virginia_paycheck`](https://calculatormcp.store/tools/west-virginia-paycheck) | 2026 single filer with one job | [West Virginia](https://tax.wv.gov/) |
| [`new_jersey_paycheck`](https://calculatormcp.store/tools/new-jersey-paycheck) | 2026 single filer with one job | [New Jersey](https://www.nj.gov/labor/ea/employer-services/rate-info/) |
| [`claude_token_cost`](https://calculatormcp.store/tools/claude-token-cost) | Estimate API charges including cache reads and writes | [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) |
| [`maryland_paycheck`](https://calculatormcp.store/tools/maryland-paycheck) | Estimate 2026 net pay by residence county | [Maryland salary](https://marylandsalarycalculator.com/) |
| [`kentucky_paycheck`](https://calculatormcp.store/tools/kentucky-paycheck) | Estimate 2026 net pay using a confirmed occupational rate | [Kentucky paycheck](https://kentuckypaycheckcalculator.com/) |
| [`lease_vs_buy_car`](https://calculatormcp.store/tools/lease-vs-buy-car) | Compare lease and purchase costs, mileage and resale equity | [Lease vs buy](https://leasevsbuycarcalculator.com/) |
| [`boat_shipping_estimate`](https://calculatormcp.store/tools/boat-shipping-estimate) | Compare seasonal freight ranges on a supported city pair | [Boat shipping](https://www.boatshippingcostcalculator.org/) |
| [`roof_square_footage`](https://calculatormcp.store/tools/roof-square-footage) | Estimate area, waste and bundles for a uniform roof | [Roof area](https://www.roofsquarefootagecalculator.com/) |
| [`square_foot_price`](https://calculatormcp.store/tools/square-foot-price) | Convert area and price, with optional US metro comparisons | [Property price](https://www.squarefootpricecalculator.com/) |
| [`debt_yield`](https://calculatormcp.store/tools/debt-yield) | Estimate debt yield, loan sizing, LTV and debt service coverage | [Debt yield](https://debtyieldcalculation.com/) |
| [`blended_rate`](https://calculatormcp.store/tools/blended-rate) | Weight two to ten loans and compare a refinance offer | [Blended rate](https://blendedratecalculator.net/) |

## Coverage and privacy

Ohio ZIP areas approximate county boundaries. Confirm the district when prompted. Boat estimates cover 211 directional routes and four profiles. [Coverage notes](COVERAGE.md) describe supported fields and the features you can use on the original sites. [Data checks](DATA.md) run twice weekly. A running installation needs a new build to pick up refreshed data.

Use synthetic examples when testing. Site referral links include the tool name. Salary, balances and personal calculation values stay out of these URLs. Review the client and host privacy policies before entering real data.


## Optional client features

Clients supporting MCP prompts can run `calculator_example` or `compare_scenarios`. The comparison prompt asks the assistant to calculate both cases using matched units. Clients supporting resources can read thirteen method guides and `calculator://coverage/catalog`. In stdio mode, method references use the local resource URI unless PUBLIC_ORIGIN points at an available site. For tools-only clients, use the same calculators directly and copy a question from the [calculator directory](https://calculatormcp.store/#library).

Each successful response includes `citation.title`, `citation.url` and `citation.version` for the method. The method URL contains no calculation inputs. Use data sources to verify underlying rates. The AI client decides which links to display.


## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No option to add a connector | Check [ChatGPT developer access](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) or [Claude connector access](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) with your workspace admin. |
| Opening `/mcp` returns 405 | A browser sends GET. Use [health](https://calculatormcp.store/health) in your browser and `/mcp` inside the client. |
| Connected but no tools | Refresh the tool list, check approvals and select the server in a new chat. |
| The assistant asks for a county or rate | Supply the missing detail. A ZIP can cross tax boundaries. |
| Too many requests | Pause before retrying. Check the daily cap if the limit persists. |

## Local setup

Use Node.js 24 and Git.

```sh
git clone https://github.com/rizwantedx-dot/calculator-mcp-server.git
cd calculator-mcp-server
npm ci
npm run build
npm run connect
```

Choose one way to connect.

- **Local assistant** — Copy the configuration printed by `npm run connect` into your client. It uses absolute paths, leaves your files untouched and lets the client start the server over stdio.
- **Browser or local HTTP** — Run `npm start` and open the [directory](http://127.0.0.1:8788/#library). Select your app in the [setup guide](http://127.0.0.1:8788/#connect) and use **Test this server**. The loopback endpoint is `http://127.0.0.1:8788/mcp`.


<details>
<summary>Local configuration by client</summary>



Use the printed configuration or follow the matching row below. Keep the checkout in place. The stdio process needs no listening port. For HTTP, keep the server running while you use it.

| Client | Setup |
|---|---|
| [Codex](https://developers.openai.com/codex/mcp/) | Merge the printed TOML into your Codex config, or run `codex mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `codex mcp get calculator-mcp`. |
| [Claude Code](https://code.claude.com/docs/en/mcp) | Run `claude mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `/mcp`. |
| [Google Antigravity](https://antigravity.google/docs/cli/mcp/) | Merge the printed mcpServers entry into the workspace's `.agents/mcp_config.json` and reload MCP. |
| VS Code, Cursor, Claude Desktop | Merge the matching printed entry into the client's MCP configuration. Review the executable path before approving. |
| [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) or [Claude on the web](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) | Requires reachable HTTPS and access to custom connectors. Paste the public endpoint in the custom server dialog. |


</details>

## Development

Run `npm test` for calculation and protocol checks. Run `npm run test:browser` with Chrome installed and port 18978 free. Use `npm run dev` for local changes. The [form playground](http://127.0.0.1:8788/playground) is available in a development checkout.

With the server running, use `npm run smoke -- http://127.0.0.1:8788` to test discovery and a real calculation. Check [health](http://127.0.0.1:8788/health) in a browser. A GET to `/mcp` returns 405 because the server expects JSON-RPC POST requests.


[Configuration and deployment checklist](docs/OPERATIONS.md) · [Hostinger deployment](HOSTINGER.md) · [Data refresh](DATA.md)

## License

The project code is available under the [MIT license](LICENSE). Third-party data, trademarks and linked content remain subject to their respective terms.

## REST for agents and automations

Import the [OpenAPI description](https://calculatormcp.store/openapi.json) or send JSON to `POST /api/<tool>`. The response matches MCP structured content. No key is required.

```sh
curl https://calculatormcp.store/api/debt_yield -H 'Content-Type: application/json' -d '{"net_operating_income":120000,"loan_amount":1500000}'
```

The example returns an 8% debt yield. On HTTP 429, wait for `Retry-After` before retrying. See [privacy](https://calculatormcp.store/privacy) for usage reporting.

# Calculator MCP

[![Build and tests](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/check.yml/badge.svg)](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/check.yml)
[![Data refresh](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/refresh.yml/badge.svg)](https://github.com/rizwantedx-dot/calculator-mcp-server/actions/workflows/refresh.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-355a47)
![Read-only tools](https://img.shields.io/badge/10_tools-read--only-5938cc)

Connect ten calculators to an AI assistant with one Model Context Protocol server. Each result includes a short answer, a numeric breakdown, assumptions and a link to the full calculator. Run locally with Node.js 24. No API key required.

[Quick start](#quick-start) · [Client setup](#client-setup) · [Tool directory](#tool-directory) · [Coverage and limits](COVERAGE.md) · [Data updates](DATA.md) · [Self-hosting](HOSTINGER.md)

## Connect to the hosted server

Add a custom MCP server named **Calculator MCP**. Choose Streamable HTTP and paste this URL.

```text
https://calculatormcp.store/mcp
```

[Setup instructions](https://calculatormcp.store/#connect) · [Browse calculators](https://calculatormcp.store/#library) · [Server health](https://calculatormcp.store/health)

The hosted service receives calculation inputs. To keep computation on your device, use the local setup below.

## Quick start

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

### Try a calculation

> Use Calculator MCP to check debt yield for $120,000 in annual net operating income and a $1.5 million loan. How much could I borrow at a 10% target yield?

**Expected result** — 8% debt yield. At a 10% target, the maximum loan based on yield alone is $1.2 million. The tool divides annual income by the loan amount for the first answer and by 0.10 for the second.

![Calculator MCP directory filtered to finance tools with calculator, prompt and method actions](docs/directory.png)

## Client setup

Use the printed configuration or follow the matching row below. Keep the checkout in place. The stdio process needs no listening port. For HTTP, keep the server running while you use it.

| Client | Setup |
|---|---|
| [Codex](https://developers.openai.com/codex/mcp/) | Merge the printed TOML into your Codex config, or run `codex mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `codex mcp get calculator-mcp`. |
| [Claude Code](https://code.claude.com/docs/en/mcp) | Run `claude mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `/mcp`. |
| [Google Antigravity](https://antigravity.google/docs/cli/mcp/) | Merge the printed mcpServers entry into the workspace's `.agents/mcp_config.json` and reload MCP. |
| VS Code, Cursor, Claude Desktop | Merge the matching printed entry into the client's MCP configuration. Review the executable path before approving. |
| [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) or [Claude on the web](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) | Requires reachable HTTPS and access to custom connectors. Paste the public endpoint in the custom server dialog. |

Verify with “Use Calculator MCP for $120,000 annual NOI on a $1.5 million loan.” Expect 8% debt yield. If tools are missing, refresh the client's server list and check its permissions.

### Optional client features

Clients supporting MCP prompts can run `calculator_example` or `compare_scenarios`. The comparison prompt asks the assistant to calculate both cases using matched units. Clients supporting resources can read ten method guides and `calculator://coverage/catalog`. In stdio mode, method references use the local resource URI unless PUBLIC_ORIGIN points at an available site. For tools-only clients, use the same calculators directly and copy a question from the [calculator directory](http://127.0.0.1:8788/#library).

Each successful response includes `citation.title`, `citation.url` and `citation.version` for the method. The method URL contains no calculation inputs. Use data sources to verify underlying rates. The AI client decides which links to display.

See [Hostinger Unlimited deployment](HOSTINGER.md) for GitHub import, archive upload and smoke tests.


## Tool directory

Choose **Open calculator** for the original web form, **AI prompt** for an editable example in your chat, or **Method** for the formula and sources. The links below open the original websites.

| Tool | What you can ask | Full calculator |
| --- | --- | --- |
| `ohio_sales_tax` | Add tax after quantity, discount and taxable shipping | [Ohio sales tax](https://ohiosalestaxcalculator.com/) |
| `ohio_sales_tax_reverse` | Extract the tax included in a receipt | [Reverse tax](https://ohiosalestaxcalculator.com/?mode=reverse) |
| `maryland_paycheck` | Estimate 2026 net pay by residence county | [Maryland salary](https://marylandsalarycalculator.com/) |
| `kentucky_paycheck` | Estimate 2026 net pay using a confirmed occupational rate | [Kentucky paycheck](https://kentuckypaycheckcalculator.com/) |
| `lease_vs_buy_car` | Compare lease and purchase costs, mileage and resale equity | [Lease vs buy](https://leasevsbuycarcalculator.com/) |
| `boat_shipping_estimate` | Compare seasonal freight ranges on a supported city pair | [Boat shipping](https://www.boatshippingcostcalculator.org/) |
| `roof_square_footage` | Estimate area, waste and bundles for a uniform roof | [Roof area](https://www.roofsquarefootagecalculator.com/) |
| `square_foot_price` | Convert area and price, with optional US metro comparisons | [Property price](https://www.squarefootpricecalculator.com/) |
| `debt_yield` | Estimate debt yield, loan sizing, LTV and debt service coverage | [Debt yield](https://debtyieldcalculation.com/) |
| `blended_rate` | Weight two to ten loans and compare a refinance offer | [Blended rate](https://blendedratecalculator.net/) |

## Coverage and privacy

Ohio ZIP areas approximate county boundaries. Confirm the district when prompted. Boat estimates cover 211 directional routes and four profiles. [Coverage notes](COVERAGE.md) describe supported fields and the features you can use on the original sites. [Data checks](DATA.md) run twice weekly. A running installation needs a new build to pick up refreshed data.

Use synthetic examples when testing. Site referral links include the tool name. Salary, balances and personal calculation values stay out of these URLs. Review the client and host privacy policies before entering real data.

## Development

Run `npm test` for calculation and protocol checks. Run `npm run test:browser` with Chrome installed and port 18978 free. Use `npm run dev` for local changes. The [form playground](http://127.0.0.1:8788/playground) is available in a development checkout.

With the server running, use `npm run smoke -- http://127.0.0.1:8788` to test discovery and a real calculation. Check [health](http://127.0.0.1:8788/health) in a browser. A GET to `/mcp` returns 405 because the server expects JSON-RPC POST requests.

## Settings

| Variable | Default | Behavior |
|---|---|---|
| PUBLIC_ORIGIN | Loopback locally, https://calculatormcp.store in production | Canonical link and citation base, no trailing slash |
| HOST | 127.0.0.1 | Keep on loopback for local use |
| PORT | 8788 | HTTP port |
| ALLOWED_ORIGINS | localhost and 127.0.0.1 at the configured port using HTTP | Comma-separated exact origins |
| QUOTA_DB | calculator-mcp.sqlite locally, ~/.calculator-mcp.sqlite in production | Local SQLite file containing UTC dates and counts |
| RATE_LIMIT_PER_MINUTE | 60 | Per direct IP per process |
| DAILY_REQUEST_CAP | 5000 | Attempted tools/call requests including invalid arguments |

No accounts, payments or leads. The application keeps aggregate daily counts and transient per-IP rate counters. The backend does not save calculation payloads. Clients, hosting providers and external sites can have separate retention policies.

## Self-hosting checklist

- Verify licensing, data rights and actual hosted capacity. Confirm DNS and HTTPS for calculatormcp.store.
- Test staging over HTTPS. Configure exact web origins, proxy trust and edge protection after verifying the real network path. Current Express settings use the direct peer address. Bypass cache and browser challenges on /mcp.
- Confirm persistent local storage works across deployment and all processes share a counter. Use a transactional shared database across hosts. SQLite is for a single machine.
- Configure monitoring for health and quota warnings. The HTTP timeout is a response deadline, not isolation for CPU-heavy work.
- Verify independent payroll examples and original form parity. Refresh expiring data before public release. Review privacy, terms, accessibility, attribution and client support.
- Test actual hosted clients and rollback. Publish a registry entry only after confirming domain ownership, approved public content and production URL. No external submission has been made.

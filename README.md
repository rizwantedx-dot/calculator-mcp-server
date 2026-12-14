# Calculator MCP

A local TypeScript MCP server with ten calculators for sales tax, take-home pay, car financing, boat freight, real estate, loans and roofing. Connect over Streamable HTTP, launch a local stdio process or use the browser interface. No API key required.

After starting the server, open [the preview](http://127.0.0.1:8788/) for editable examples and copyable results. The browser sends the same tool calls as an MCP client. Inputs stay out of the URL. Links to calculator websites include the tool name in campaign tags.

## Coverage

- Ohio forward and reverse sales tax accept a county or five-digit ZIP. Try “How much tax on $250 in 43215 on November 1, 2026?” ZIP areas are approximate. The tool asks for confirmation in split jurisdictions.
- Boat freight covers 211 directed routes. Supply a pickup and destination city, supported vessel profile and season. For example, compare October–March with April–September from Annapolis, MD to Boston, MA for a 24 ft center console with an 8.5 ft beam.
- [Automatic refresh checks](DATA.md#automatic-updates) run twice weekly. The installed dataset changes when a new validated build is deployed.

## Connect a client

The planned public endpoint is `https://calculatormcp.store/mcp`. Until deployment, use the local URL below. The [connection panel](http://127.0.0.1:8788/#connect) includes setup for ChatGPT, Codex, Claude, Claude Code, Google Antigravity, VS Code and Cursor. Test an example there before connecting.

### Local setup without running a separate server

Install Node.js 24, clone the repository, then run these commands in the checkout.

```sh
npm ci
npm run build
npm run connect
```

The last command prints ready-to-merge settings with your absolute paths. It makes no changes to client files. Keep the checkout in place. Your client starts Node and runs the calculators locally. No listening port or SQLite file is needed. Use the Node executable directly for stdio so package manager output cannot corrupt protocol messages.

| Client | Setup |
|---|---|
| [Codex](https://developers.openai.com/codex/mcp/) | Merge the printed TOML into your Codex config, or run `codex mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `codex mcp get calculator-mcp`. |
| [Claude Code](https://code.claude.com/docs/en/mcp) | Run `claude mcp add calculator-mcp -- node "/absolute/path/to/dist/stdio.js"`. Check `/mcp`. |
| [Google Antigravity](https://antigravity.google/docs/cli/mcp/) | Merge the printed mcpServers entry into the workspace's `.agents/mcp_config.json` and reload MCP. |
| VS Code, Cursor, Claude Desktop | Merge the matching printed entry into the client's MCP configuration. Review the executable path before approving. |
| [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) or [Claude on the web](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) | Requires reachable HTTPS and access to custom connectors. After deployment, paste the public endpoint in the custom server dialog. |

Verify with “Use Calculator MCP for $120,000 annual NOI on a $1.5 million loan.” Expect 8% debt yield. If tools are missing, refresh the client's server list and check its permissions.

### Optional client features

Clients supporting MCP prompts can run `calculator_example` or `compare_scenarios`. The comparison prompt asks the assistant to calculate both cases using matched units. Clients supporting resources can read ten method guides and `calculator://coverage/catalog`. In stdio mode, method references use the local resource URI unless PUBLIC_ORIGIN points at an available site. For tools-only clients, use the same calculators directly and copy a question from the [example picker](http://127.0.0.1:8788/#try).

Each successful response includes `citation.title`, `citation.url` and `citation.version` for the method. The method URL contains no calculation inputs. Use data sources to verify underlying rates. The AI client decides which links to display.

See [Hostinger Unlimited deployment](HOSTINGER.md) for GitHub import, archive upload and smoke tests.

## Quick start

Use Node.js 24. From the project directory run `npm ci`, `npm run build`, `npm test`, then `npm start`. For an edit-and-run cycle use `npm run dev`. Run `npm run test:browser` with local Chrome installed and port 18978 available.

Use Streamable HTTP at `http://127.0.0.1:8788/mcp`. No token is needed. This local server is for clients on the same machine. A remote AI service cannot reach this loopback address. Verify liveness at [/health](http://127.0.0.1:8788/health). A GET to /mcp returning 405 is intentional.

### Sample questions

- What was Ohio tax on $250 of taxable goods in Franklin County on November 1, 2026?
- What part of a $108 Franklin County receipt was tax on December 1, 2026?
- Estimate 2026 biweekly take-home on $65,000 in Baltimore City as a single resident with no allowances.
- Estimate weekly take-home at $25/hour for 40 hours in Kentucky for 2026 with a confirmed 1% combined local tax.
- Estimate a 24 ft center console with an 8.5 ft beam on a carrier trailer from Miami to Tampa in December.
- Compare a $375 monthly lease with $2,000 down for 36 months to buying a $30,000 car with $3,000 down at 5% for 60 months and selling for $19,000 after 36 months.
- What is debt yield on $120,000 annual NOI and a $1.5 million loan?
- What is my blended rate for $200,000 at 5% and $100,000 at 8%?
- How many bundles for a 40 by 30 ft roof footprint including overhangs with 6/12 pitch?
- Compare $360,000 for 1,800 square feet with Houston listing prices.

See [data notes](DATA.md) before using estimates. All ten tools are implemented for defined scenarios. Parity with every original web form remains unverified.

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

## Before public deployment

- Verify licensing, data rights and actual hosted capacity. Confirm DNS and HTTPS for calculatormcp.store.
- Test staging over HTTPS. Configure exact web origins, proxy trust and edge protection after verifying the real network path. Current Express settings use the direct peer address. Bypass cache and browser challenges on /mcp.
- Confirm persistent local storage works across deployment and all processes share a counter. Use a transactional shared database across hosts. SQLite is for a single machine.
- Configure monitoring for health and quota warnings. The HTTP timeout is a response deadline, not isolation for CPU-heavy work.
- Verify independent payroll examples and original form parity. Refresh expiring data before public release. Review privacy, terms, accessibility, attribution and client support.
- Test actual hosted clients and rollback. Publish a registry entry only after confirming domain ownership, approved public content and production URL. No external submission has been made.

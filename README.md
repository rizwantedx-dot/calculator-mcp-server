# Calculator MCP

A local TypeScript MCP server with ten calculators for sales tax, take-home pay, car financing, boat freight, real estate, loans and roofing. Connect over Streamable HTTP or use the included browser interface. No API key required.

After starting the server, open [the preview](http://127.0.0.1:8788/) for editable examples and copyable results. The browser sends the same tool calls as an MCP client. Inputs stay out of the URL. Links to calculator websites include the tool name in campaign tags.

## Connect a client

The planned public endpoint is `https://calculatormcp.store/mcp`. Until deployment, use the local URL below. The [connection panel](http://127.0.0.1:8788/#connect) provides a VS Code installation link, copyable Cursor and VS Code configurations, and ChatGPT and Claude setup guidance.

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

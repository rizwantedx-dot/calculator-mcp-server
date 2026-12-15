# Server operations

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

No accounts, payments or leads. The application keeps transient per-IP rate counters, daily website activity and 90 days of tool timestamps, names, client software/version, transport and status. The backend does not save calculation payloads. Clients, hosting providers and external sites can have separate retention policies.

## Self-hosting checklist

- Verify licensing, data rights and actual hosted capacity. Confirm DNS and HTTPS for calculatormcp.store.
- Test staging over HTTPS. Configure exact web origins, proxy trust and edge protection after verifying the real network path. Current Express settings use the direct peer address. Bypass cache and browser challenges on /mcp.
- Confirm persistent local storage works across deployment and all processes share a counter. Use a transactional shared database across hosts. SQLite is for a single machine.
- Configure monitoring for health and quota warnings. The HTTP timeout is a response deadline, not isolation for CPU-heavy work.
- Verify independent payroll examples and original form parity. Refresh expiring data before public release. Review privacy, terms, accessibility, attribution and client support.
- Test actual hosted clients and rollback. Publish a registry entry only after confirming domain ownership, approved public content and production URL. No external submission has been made.

## Usage report

On the configured Windows account run `./scripts/report.ps1 -Days 7` for daily UTC counts. The encrypted bearer key stays outside Git. Other installations can set REPORT_KEY_SHA256 to the lowercase SHA-256 digest of a random 64-character uppercase hexadecimal bearer key. Client names are self-reported. Missing or expired sessions appear as unknown. Website counters measure actions, not unique people. External install clicks do not confirm installation. Optional GA4 events use calc_item and screen_group. Keep calculator fields, prompts and search text out of telemetry.

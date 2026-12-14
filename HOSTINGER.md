# Calculator MCP on Hostinger Unlimited

Use a Node.js Web App, not static hosting. [Hostinger deployment instructions](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/).

## Current deployment

Production runs Express on Node.js 24 at [Calculator MCP](https://calculatormcp.store). The [Check workflow](.github/workflows/check.yml) packages a tested main commit after the dependency audit. Pull requests never publish a release archive. The data refresh job explicitly dispatches Check after pushing updated tables.

A Windows Task Scheduler task named **Calculator MCP - Publish main** checks GitHub every five minutes during the signed-in session. The local publisher uses Git Credential Manager for GitHub and the authenticated Hostinger CLI for hosting. Neither hosting credentials nor local login files are copied into the repository. The PC needs to be awake and online for new deployments. The hosted server continues serving the last successful build while the PC is offline.

- The installed copy of [publish-main.ps1](scripts/publish-main.ps1) runs from `%LOCALAPPDATA%\CalculatorMCP\Deploy` alongside the verified Hostinger CLI. Review changes before updating this local copy. The task never runs a downloaded script on the PC.
- It checks the main SHA, successful workflow, artifact digest and embedded revision. It then deploys the precompiled archive to the fixed domain and checks [revision](https://calculatormcp.store/revision.json) and [health](https://calculatormcp.store/health). The local deployment.log records attempts. An unchanged deployed SHA skips the upload.
- If a build fails, inspect the Actions run and Hostinger build logs before retrying. If the package expired, run Check manually on main. For an expired login, sign in again through the corresponding local client. Avoid changing GitHub App permissions.
- To pause uploads, disable the scheduled task. To roll back, revert the faulty change on main and wait for Check to pass. After a manual deployment, clear the local deployed.txt marker only when ready to resume publishing from main.

## Alternative hPanel settings

Create a Web App under Websites. Test first on a temporary HTTPS domain. Choose one deployment method.

| Setting | GitHub import | Upload archive |
|---|---|---|
| Source | https://github.com/rizwantedx-dot/calculator-mcp-server · main | Calculator-MCP-Hostinger.zip |
| Framework | Express | Express |
| Node | 24.x | 24.x |
| Root | Repository root | Archive root |
| Package manager | npm | npm |
| Install | npm ci --include=dev | npm ci --omit=dev |
| Build | npm run build | Already compiled. Leave build empty or use npm run build to check files. |
| Entry | server.js | server.js |
| Start if requested | npm start | npm start |

The build requires TypeScript. If only a build command is available on the Git import, use `npm ci --include=dev && npm run build`. Keep the project root, public and dist together. The ZIP is a separate deployment option and has no Git auto-deploy. Only enable automatic deployment after the branch has required checks.

## Environment

Set these variables in hPanel. For staging replace PUBLIC_ORIGIN with the exact temporary HTTPS origin, without a trailing slash. Do not override the platform PORT.

```dotenv
NODE_ENV=production
HOST=0.0.0.0
PUBLIC_ORIGIN=https://calculatormcp.store
RATE_LIMIT_PER_MINUTE=60
DAILY_REQUEST_CAP=5000
```

Node 24 must support node:sqlite. Production uses the app account's home directory for .calculator-mcp.sqlite. Verify write access and persistence after a redeploy. Set QUOTA_DB to a separate writable absolute path outside the public folder for each environment sharing a home directory. Use shared transactional storage if instances run across machines. Only aggregate dates and counts are stored.

By default Express uses the direct peer IP. Confirm with Hostinger which reverse proxy addresses are trusted and whether they replace forwarded headers. Configure TRUSTED_PROXIES only with verified comma-separated IPs or CIDRs. Test two clients and confirm independent limits. Otherwise a shared proxy can consume the whole per-IP allowance. ALLOWED_ORIGINS can list additional exact trusted browser origins. Native clients can omit Origin.

## Go live

1. Check the staging origin with `npm run smoke -- https://YOUR-STAGING-HOST` from the source checkout. The test consumes one synthetic calculation. Check all examples, origin rejection and data coverage before announcing availability.
2. After registration, connect calculatormcp.store in hPanel. Use the DNS values shown for this app. Enable TLS and force HTTPS. If using Cloudflare, use strict TLS, bypass cache on /mcp and /health and avoid interactive challenges on /mcp. Redirect www to the canonical origin.
3. Set PUBLIC_ORIGIN to the final origin and redeploy. Run `npm run smoke -- https://calculatormcp.store`. Verify the setup links, review privacy and terms, and test real AI clients before directory submission.
4. Monitor /health and quota warnings. For scheduled releases verify the refresh workflow dispatches Check and the installed publisher picks up the new revision. Check /coverage.json against src/data/freshness.json after deployment. ZIP uploads are fixed snapshots. Rebuild and upload them manually after updates. Review new payroll years separately. For rollback, redeploy a previously tested revision or archive while retaining the quota file. Check health and run smoke tests again.

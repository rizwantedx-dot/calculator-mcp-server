import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const entry = fileURLToPath(new URL("../dist/stdio.js", import.meta.url));
if (!existsSync(entry)) throw Error("Run npm run build first.");
const config = { command: process.execPath, args: [entry] };
console.log(
  "Local Calculator MCP — choose one configuration. No HTTP server required.\n",
);
console.log(
  "Codex (~/.codex/config.toml)\n[mcp_servers.calculator-mcp]\ncommand = " +
    JSON.stringify(config.command) +
    "\nargs = " +
    JSON.stringify(config.args),
);
console.log(
  "\nClaude Desktop, Cursor or Antigravity (merge into existing mcpServers)\n" +
    JSON.stringify({ mcpServers: { "calculator-mcp": config } }, null, 2),
);
console.log(
  "\nVS Code (.vscode/mcp.json)\n" +
    JSON.stringify(
      { servers: { "calculator-mcp": { type: "stdio", ...config } } },
      null,
      2,
    ),
);

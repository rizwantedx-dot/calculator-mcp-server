import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
const base = new URL(process.argv[2] || "http://127.0.0.1:8788").origin;
const canonical = new URL(process.argv[3] || base).origin;
const get = async (path) => {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  assert.equal(response.status, 200, path);
  return response.text();
};
assert.equal(JSON.parse(await get("/health")).status, "ok");
const html = await get("/");
assert.ok(
  html.includes("Calculator MCP") &&
    html.includes('id="vscode"') &&
    html.includes('href="' + canonical + '/"'),
);
const sitemap = await get("/sitemap.xml");
for (const path of ["/privacy", "/terms", "/robots.txt"]) await get(path);
const client = new Client({ name: "deployment-check", version: "1" });
try {
  await client.connect(
    new StreamableHTTPClientTransport(new URL("/mcp", base)),
  );
  assert.equal(client.getServerVersion()?.title, "Calculator MCP");
  const { tools } = await client.listTools();
  const prompts = await client.listPrompts();
  assert.ok(prompts.prompts.some((p) => p.name === "compare_scenarios"));
  assert.equal((await client.listResources()).resources.length, 14);
  const guide = await client.readResource({
    uri: canonical + "/tools/debt-yield",
  });
  assert.match(guide.contents[0].text, /annual net operating income/);
  assert.equal(tools.length, 13);
  for (const tool of tools) {
    const path = "/tools/" + tool.name.replaceAll("_", "-");
    assert.ok(
      sitemap.includes(canonical + path) &&
        html.includes('href="' + path + '"'),
    );
    const page = await get(path);
    assert.ok(
      page.includes("Worked example") &&
        page.includes('href="' + canonical + path + '"'),
    );
  }
  const r = await client.callTool({
    name: "debt_yield",
    arguments: { net_operating_income: 120000, loan_amount: 1500000 },
  });
  assert.equal(r.structuredContent.result.debt_yield_percent, 8);
  assert.equal(
    r.structuredContent.citation.url,
    canonical + "/tools/debt-yield",
  );
  assert.ok(r.content[0].text.includes(r.structuredContent.citation.url));
  console.log(
    "Verified health, homepage, policies, sitemap, thirteen methods, MCP discovery, sample calculation and citation at " +
      base,
  );
} finally {
  await client.close();
}

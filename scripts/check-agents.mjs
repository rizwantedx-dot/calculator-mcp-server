import assert from "node:assert/strict";
import { once } from "node:events";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
let base = process.argv[2],
  service,
  server;
const client = new Client({ name: "calculator-agent-audit", version: "1" });
try {
  if (!base) {
    process.env.PORT = "19384";
    base = process.env.PUBLIC_ORIGIN = "http://127.0.0.1:19384";
    const { createApp } = await import("../dist/server.js");
    service = createApp(":memory:");
    server = service.app.listen(19384, "127.0.0.1");
    await once(server, "listening");
  }
  const catalog = await (await fetch(base + "/agents.json")).json();
  assert.equal(catalog.endpoint, base + "/mcp");
  const index = await (await fetch(base + "/llms.txt")).text();
  await client.connect(
    new StreamableHTTPClientTransport(new URL(catalog.endpoint)),
  );
  const { tools } = await client.listTools();
  assert.equal(tools.length, 10);
  assert.deepEqual(
    catalog.tools.map((t) => t.name),
    tools.map((t) => t.name),
  );
  async function run(name, args) {
    const r = await client.callTool({ name, arguments: args });
    assert.ok(!r.isError, name + " " + r.content[0].text);
    return r.structuredContent;
  }
  for (const t of catalog.tools) {
    const tool = tools.find((v) => v.name === t.name);
    assert.deepEqual(t.inputSchema, tool.inputSchema);
    assert.deepEqual(t.outputSchema, tool.outputSchema);
    assert.ok(index.includes(t.method));
    const output = await run(t.name, t.example.params.arguments);
    assert.equal(output.citation.url, t.method);
    console.log(t.name, output.summary);
  }
  const csv = await (await fetch(base + "/research/paychecks-2026.csv")).text();
  const rows = csv.trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length, 3);
  for (const row of rows) {
    const [gross_pay, md, ky, gap] = row.split(",").map(Number);
    const common = {
      gross_pay,
      income_frequency: "annual",
      pay_frequency: "annual",
      tax_year: 2026,
      filing_status: "single",
    };
    for (const [name, fields, net] of [
      ["maryland_paycheck", { county: "Baltimore City", allowances: 0 }, md],
      ["kentucky_paycheck", { occupational_tax_percent: 2.2 }, ky],
    ]) {
      const result = await run(name, { ...common, ...fields });
      assert.equal(result.result.net_annual, net);
    }
    assert.equal(Math.round((ky - md) * 100), Math.round(gap * 100));
  }
  console.log("All tool examples and six study cases passed");
} finally {
  await client.close();
  server?.close();
  service?.close();
}

import { readFileSync } from "node:fs";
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
  assert.equal(tools.length, 13);
  assert.deepEqual(
    catalog.tools.map((t) => t.name),
    tools.map((t) => t.name),
  );
  async function run(name, args) {
    const r = await client.callTool({ name, arguments: args });
    assert.ok(!r.isError, name + " " + r.content[0].text);
    return r.structuredContent;
  }
  const compact = await (await fetch(base + "/agents/tools.json")).json();
  assert.deepEqual(
    compact.tools.map((t) => t.name).sort(),
    tools.map((t) => t.name).sort(),
  );
  assert.equal(
    (await fetch(base + "/agents/tools/nonexistent.json")).status,
    404,
  );
  const expected = {
    ohio_sales_tax: ["total", 270],
    ohio_sales_tax_reverse: ["pre_tax_amount", 100],
    maryland_paycheck: ["net_per_period", 1906.26],
    kentucky_paycheck: ["net_per_period", 802.68],
    west_virginia_paycheck: ["net_annual", 48367.9],
    new_jersey_paycheck: ["net_annual", 48180.35],
    debt_yield: ["debt_yield_percent", 8],
    blended_rate: ["blended_rate_percent", 6],
    lease_vs_buy_car: ["difference", 1543.14],
    boat_shipping_estimate: ["estimate_low", 515],
    roof_square_footage: ["bundle_estimate", 45],
    square_foot_price: ["price_per_sq_ft", 200],
    claude_token_cost: ["total_cost", 0.06],
  };
  for (const t of catalog.tools) {
    const choice = compact.tools.find((x) => x.name === t.name);
    assert.ok(choice.use.length > 15);
    assert.equal(choice.schema, base + "/agents/tools/" + t.name + ".json");
    const detail = await (await fetch(choice.schema)).json();
    assert.deepEqual(detail.inputSchema, t.inputSchema);
    assert.deepEqual(detail.rest.body, t.example.params.arguments);
    assert.equal(detail.rest.url, base + "/api/" + t.name);
    const tool = tools.find((v) => v.name === t.name);
    assert.deepEqual(t.inputSchema, tool.inputSchema);
    assert.deepEqual(t.outputSchema, tool.outputSchema);
    assert.ok(index.includes(t.method));
    const output = await run(t.name, t.example.params.arguments);
    const [field, value] = expected[t.name];
    assert.equal(output.result[field], value, t.name);
    assert.equal(output.citation.url, t.method);
    const rest = await fetch(base + "/api/" + t.name, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(t.example.params.arguments),
    });
    assert.equal(rest.status, 200);
    assert.deepEqual(await rest.json(), output);
    assert.deepEqual(t.inputSchema.examples, [t.example.params.arguments]);
    assert.ok(
      output.source_url.includes(
        "utm_source=calculator-mcp&utm_medium=mcp&utm_campaign=" + t.name,
      ),
    );
    console.log(t.name, output.summary);
  }
  const ambiguous = await client.callTool({
    name: "maryland_paycheck",
    arguments: {
      gross_pay: 60000,
      county: "Baltimore",
      pay_frequency: "annual",
      tax_year: 2026,
    },
  });
  assert.equal(ambiguous.isError, true);
  assert.match(ambiguous.content[0].text, /Baltimore City or Baltimore County/);
  const workflow = JSON.parse(
    readFileSync("integrations/automation/n8n.json", "utf8"),
  );
  const blueprint = JSON.parse(
    readFileSync("integrations/automation/make.json", "utf8"),
  );
  for (const action of [
    workflow.nodes[1].parameters,
    blueprint.flow[0].mapper,
  ]) {
    assert.equal(action.url, "https://calculatormcp.store/api/debt_yield");
    assert.equal(action.method.toUpperCase(), "POST");
    const result = await run(
      "debt_yield",
      JSON.parse(action.jsonBody ?? action.data),
    );
    assert.equal(result.result.debt_yield_percent, 8);
  }
  const csv = await (await fetch(base + "/research/paychecks-2026.csv")).text();
  const rows = csv.trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length, 3);
  for (const row of rows) {
    const [gross_pay, md, ky, gap, wv, wvgap] = row.split(",").map(Number);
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
    const west = await run("west_virginia_paycheck", {
      gross_pay,
      pay_frequency: "annual",
      tax_year: 2026,
      allowances: 1,
      charleston_weeks: 52,
    });
    assert.equal(west.result.net_annual, wv);
    assert.equal(Math.round((wv - md) * 100), Math.round(wvgap * 100));
    assert.equal(Math.round((ky - md) * 100), Math.round(gap * 100));
  }
  console.log("All tool examples and nine study cases passed");
} finally {
  await client.close();
  server?.close();
  service?.close();
}

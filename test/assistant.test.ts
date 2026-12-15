import { test, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { makeServer } from "../src/mcp-server.js";
import routes from "../src/data/boats.json" with { type: "json" };
import { resolve } from "node:path";

test("standalone local client works with no port, HTTP server or public domain", async () => {
  const client = new Client({ name: "local-check", version: "1" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [resolve("dist/stdio.js")],
    env: {},
  });
  try {
    await client.connect(transport);
    const tools = await client.listTools();
    expect(tools.tools).toHaveLength(13);
    const prompts = await client.listPrompts();
    expect(prompts.prompts.map((p) => p.name)).toEqual([
      "calculator_example",
      "compare_scenarios",
    ]);
    const resources = await client.listResources();
    expect(resources.resources).toHaveLength(14);
    for (const tool of tools.tools) {
      const example = await client.getPrompt({
        name: "calculator_example",
        arguments: { calculator: tool.name },
      });
      expect(example.messages[0].content).toMatchObject({
        type: "text",
        text: expect.stringContaining("Show the calculation"),
      });
    }
    const compare = await client.getPrompt({
      name: "compare_scenarios",
      arguments: { first: "40 ft by 30 ft at 6/12", second: "8/12 pitch" },
    });
    expect(compare.messages[0].content).toMatchObject({
      text: expect.stringContaining("8/12 pitch"),
    });
    const r = await client.callTool({
      name: "debt_yield",
      arguments: { loan_amount: 1500000, net_operating_income: 120000 },
    });
    expect(r.structuredContent).toMatchObject({
      summary: "8% debt yield.",
      citation: { url: "calculator://methods/debt_yield" },
    });
    const guide = await client.readResource({
      uri: "calculator://methods/debt_yield",
    });
    expect(guide.contents[0].text).toContain("annual net operating income");
    const coverage = await client.readResource({
      uri: "calculator://coverage/catalog",
    });
    expect(
      JSON.parse(String(coverage.contents[0].text)).boats.routes,
    ).toHaveLength(routes.length);
  } finally {
    await client.close();
  }
}, 15000);

test("everyday input variations and clarification questions", async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = makeServer(),
    client = new Client({ name: "assistant-check", version: "1" });
  try {
    await Promise.all([server.connect(a), client.connect(b)]);
    await client.listTools();
    const ask = (name: string, args: Record<string, unknown>) =>
      client.callTool({ name, arguments: args });
    for (const fields of [{ total_price: 360000 }, { price_per_sq_ft: 200 }]) {
      const r = await ask("square_foot_price", { area_sq_ft: 1800, ...fields });
      expect(r.structuredContent?.result).toEqual({
        area_sq_ft: 1800,
        total_price: 360000,
        price_per_sq_ft: 200,
      });
    }
    const roof = await ask("roof_square_footage", {
      length_ft: 40,
      width_ft: 30,
      pitch: "6 : 12",
    });
    expect(roof.structuredContent?.summary).toMatch(/^45 bundles/);
    const md = await ask("maryland_paycheck", {
      gross_pay: 50000,
      county: "Baltimore",
      tax_year: 2026,
      pay_frequency: "weekly",
    });
    expect(md._meta).toMatchObject({
      code: "ambiguous_location",
      question: expect.stringContaining("Baltimore City or Baltimore County"),
    });
    const ky = await ask("kentucky_paycheck", {
      gross_pay: 52000,
      pay_frequency: "weekly",
      tax_year: 2026,
    });
    expect(ky._meta).toMatchObject({ code: "missing_rate" });
    const oh = await ask("ohio_sales_tax", {
      county: "Frankln",
      amount: 250,
      purchase_date: "2026-11-01",
    });
    expect(oh._meta).toMatchObject({
      question: expect.stringContaining("Franklin"),
    });
  } finally {
    await client.close();
    await server.close();
  }
});

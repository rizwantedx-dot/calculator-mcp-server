import { test, expect } from "vitest";
import { createApp } from "../src/server.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";

async function start(file = ":memory:", cap = 100) {
  const service = createApp(file, cap);
  const listener = service.app.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const address = listener.address();
  if (!address || typeof address === "string") throw Error();
  const url = new URL("http://127.0.0.1:" + address.port + "/mcp");
  return {
    url,
    stop: async () => {
      await new Promise<void>((resolve) => listener.close(() => resolve()));
      service.close();
    },
  };
}

test("real MCP client discovers and validates every enabled tool", async () => {
  const { url, stop } = await start();
  const client = new Client({ name: "contract", version: "1" });
  try {
    await client.connect(new StreamableHTTPClientTransport(url));
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "blended_rate",
      "boat_shipping_estimate",
      "claude_token_cost",
      "debt_yield",
      "kentucky_paycheck",
      "lease_vs_buy_car",
      "maryland_paycheck",
      "new_jersey_paycheck",
      "ohio_sales_tax",
      "ohio_sales_tax_reverse",
      "roof_square_footage",
      "square_foot_price",
      "west_virginia_paycheck",
    ]);
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.outputSchema).toBeDefined();
    }
    const call = (name: string, args: Record<string, unknown>) =>
      client.callTool({ name, arguments: args });
    const cases: [string, Record<string, unknown>, Record<string, number>][] = [
      [
        "debt_yield",
        {
          net_operating_income: 120000,
          loan_amount: 1500000,
          property_value: 2000000,
        },
        { debt_yield_percent: 8, ltv_percent: 75 },
      ],
      [
        "blended_rate",
        {
          loans: [
            { balance: 200000, rate_percent: 5 },
            { balance: 100000, rate_percent: 8 },
          ],
        },
        { blended_rate_percent: 6, annual_interest: 18000 },
      ],
      [
        "roof_square_footage",
        { length_ft: 50, width_ft: 40, pitch: "0/12" },
        { bundle_estimate: 66, squares_with_waste: 22 },
      ],
      [
        "roof_square_footage",
        { length_ft: 40, width_ft: 30 },
        { roof_area_sq_ft: 1341.64, bundle_estimate: 45 },
      ],
      [
        "square_foot_price",
        { mode: "price_per_sq_ft", area_sq_ft: 1800, total_price: 360000 },
        { price_per_sq_ft: 200 },
      ],
      [
        "square_foot_price",
        { mode: "total_price", area_sq_ft: 1.5, price_per_sq_ft: 1.01 },
        { total_price: 1.52 },
      ],
    ];
    for (const [name, args, result] of cases) {
      const reply = await call(name, args);
      expect(reply.structuredContent).toMatchObject({
        tool: name,
        result,
        source_url: expect.stringContaining("utm_campaign=" + name),
      });
    }
    for (const [name, args] of [
      ["debt_yield", { loan_amount: 0, net_operating_income: 1 }],
      ["blended_rate", { loans: [] }],
      ["roof_square_footage", { width_ft: 2, length_ft: 3, pitch: "7/0" }],
      ["square_foot_price", { mode: "total_price", area_sq_ft: 4 }],
    ] as const) {
      expect((await call(name, args)).isError).toBe(true);
    }
  } finally {
    await client.close();
    await stop();
  }
});

test("HTTP safeguards and atomic quota across restarts", async () => {
  const dir = mkdtempSync(join(tmpdir(), "calculator-mcp-"));
  try {
    for (let i = 0; i < 2; i++) {
      const { url, stop } = await start(join(dir, "quota.sqlite"), 1);
      try {
        expect((await fetch(url)).status).toBe(405);
        expect(
          (await fetch(url, { headers: { Origin: "https://example.org" } }))
            .status,
        ).toBe(403);
        const post = (body: unknown) =>
          fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json, text/event-stream",
            },
            body: JSON.stringify(body),
          });
        expect((await post({ data: "a".repeat(33000) })).status).toBe(413);
        const request = {
          jsonrpc: "2.0",
          method: "tools/call",
          id: 1,
          params: {
            name: "debt_yield",
            arguments: { loan_amount: 10, net_operating_income: 2 },
          },
        };
        const responses = await Promise.all([post(request), post(request)]);
        expect(responses.map((r) => r.status).sort()).toEqual(
          i ? [429, 429] : [200, 429],
        );
      } finally {
        await stop();
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("method pages and citation links use the configured HTTPS origin without inputs", async () => {
  const before = process.env.PUBLIC_ORIGIN;
  process.env.PUBLIC_ORIGIN = "https://calculatormcp.store";
  const { url, stop } = await start();
  try {
    const get = async (path: string) =>
      (await fetch(new URL(path, url))).text();
    const home = await get("/");
    expect(home).toContain("Calculator MCP");
    const sitemap = await get("/sitemap.xml");
    const docs = [
      ...sitemap.matchAll(
        /<loc>https:\/\/calculatormcp\.store(\/tools\/[^<]+)<\/loc>/g,
      ),
    ];
    expect(docs).toHaveLength(13);
    for (const [, path] of docs) {
      expect(home).toContain(path);
      const doc = await get(path);
      expect(doc).toContain("Worked example");
      expect(doc).toContain("https://calculatormcp.store" + path);
    }
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Origin: process.env.PUBLIC_ORIGIN,
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method: "tools/call",
        params: {
          name: "debt_yield",
          arguments: { loan_amount: 7654321, net_operating_income: 25000 },
        },
      }),
    });
    const { result } = await response.json();
    expect(result.structuredContent.citation.url).toBe(
      "https://calculatormcp.store/tools/debt-yield",
    );
    expect(result.content[0].text).toContain(
      result.structuredContent.citation.url,
    );
  } finally {
    if (before === undefined) delete process.env.PUBLIC_ORIGIN;
    else process.env.PUBLIC_ORIGIN = before;
    await stop();
  }
});

import { DatabaseSync } from "node:sqlite";
test("private usage counts attribute MCP outcomes without arguments", async () => {
  const dir = mkdtempSync(join(tmpdir(), "usage-")),
    file = join(dir, "calls.sqlite");
  const { url, stop } = await start(file);
  const c = new Client({ name: "report-test", version: "1.2.3" });
  try {
    await c.connect(new StreamableHTTPClientTransport(url));
    for (const args of [
      { net_operating_income: 123456, loan_amount: 1500000 },
      {},
    ]) {
      await c.callTool({ name: "debt_yield", arguments: args });
    }
    const db = new DatabaseSync(file);
    try {
      const rows = db.prepare("SELECT * FROM daily_usage").all();
      expect(rows.length).toBe(2);
      for (const row of rows)
        expect(row).toMatchObject({
          client: "report-test",
          version: "1.2.3",
          channel: "mcp",
          tool: "debt_yield",
          calls: 1,
        });
      expect(
        JSON.stringify(db.prepare("SELECT * FROM usage_log").all()),
      ).not.toContain("123456");
    } finally {
      db.close();
    }
    expect((await fetch(new URL("/reports/usage", url))).status).toBe(404);
  } finally {
    await c.close();
    await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});

// Save as agent.mjs and run with Node.js 24 after installing @modelcontextprotocol/sdk@1.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = new URL(process.argv[2] || "https://calculatormcp.store/mcp");
const client = new Client({ name: "calculator-example", version: "1.0.0" });
try {
  await client.connect(new StreamableHTTPClientTransport(endpoint));
  const { tools } = await client.listTools();
  const tool = tools.find((t) => t.name === "debt_yield");
  if (!tool) throw Error("Debt yield unavailable. Refresh the server list.");
  const response = await client.callTool({
    name: tool.name,
    arguments: { net_operating_income: 120000, loan_amount: 1500000 },
  });
  if (response.isError) throw Error(response.content[0].text);
  const { result, assumptions, citation } = response.structuredContent;
  if (result.debt_yield_percent !== 8) throw Error("Unexpected sample result");
  console.log(JSON.stringify({ result, assumptions, citation }, null, 2));
} finally {
  await client.close();
}

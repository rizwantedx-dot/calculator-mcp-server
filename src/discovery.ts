import type { Express } from "express";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { makeServer } from "./mcp-server.js";
import { examples } from "./examples.js";
import { toolPath, version } from "./catalog.js";
import { questions } from "./assistant.js";

async function describe(origin: string) {
  const server = makeServer(),
    client = new Client({ name: "catalog", version });
  const [a, b] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(a);
    await client.connect(b);
    const { tools } = await client.listTools();
    return {
      name: "Calculator MCP",
      version,
      endpoint: origin + "/mcp",
      transport: "streamable-http",
      authentication: "none",
      instructions: client.getInstructions(),
      tools: tools.map((t) => ({
        ...t,
        method: origin + toolPath(t.name),
        example: {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: t.name,
            arguments: examples[t.name as keyof typeof examples],
          },
        },
      })),
    };
  } finally {
    await client.close();
    await server.close();
  }
}
export function discovery(app: Express, origin: string) {
  let catalog: ReturnType<typeof describe> | undefined;
  app.get("/agents.json", async (_, res) => {
    try {
      catalog ??= describe(origin);
      res.json(await catalog);
    } catch (e) {
      catalog = undefined;
      throw e;
    }
  });
  app.get("/llms.txt", (_, res) =>
    res
      .type("text/plain")
      .send(
        [
          "# Calculator MCP",
          "",
          "> Ten read-only calculators. No account or API key. Use an MCP client over Streamable HTTP at " +
            origin +
            "/mcp. Initialize before calling tools. Never send personal identifiers.",
          "",
          "## Start here",
          "- [Agent quick start](" + origin + "/agents/)",
          "- [Tool schemas and example JSON-RPC calls](" +
            origin +
            "/agents.json)",
          "- [Guides and research](" + origin + "/blog/)",
          "",
          "## Calculation methods",
          ...Object.entries(questions).map(
            ([k, q]) => "- [" + k + "](" + origin + toolPath(k) + "): " + q,
          ),
          "",
        ].join("\n"),
      ),
  );
}

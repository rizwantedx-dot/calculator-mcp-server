import { intents } from "./intents.js";
import { readFileSync } from "node:fs";
import { LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/sdk/types.js";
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
  const manifest = JSON.parse(
    readFileSync(new URL("../server.json", import.meta.url), "utf8"),
  );
  app.get("/server.json", (_, res) => res.json(manifest));
  app.get("/.well-known/mcp/server-card.json", (_, res) =>
    res.json({
      version: "1.0",
      protocolVersion: LATEST_PROTOCOL_VERSION,
      serverInfo: {
        name: "calculator-mcp",
        title: manifest.title,
        version,
        websiteUrl: origin,
      },
      description: manifest.description,
      iconUrl: origin + "/icon.svg",
      documentationUrl: origin + "/agents/",
      transport: { type: "streamable-http", endpoint: origin + "/mcp" },
      capabilities: {
        tools: { listChanged: true },
        resources: { listChanged: true },
        prompts: { listChanged: true },
      },
      authentication: { required: false },
      registryName: manifest.name,
    }),
  );
  let catalog: ReturnType<typeof describe> | undefined;
  app.get("/agents/tools.json", (_, res) => {
    res.json({
      endpoint: origin + "/mcp",
      version,
      authentication: "none",
      tools: Object.entries(intents).map(([name, use]) => ({
        name,
        use,
        schema: origin + "/agents/tools/" + name + ".json",
      })),
    });
  });
  app.get("/agents/tools/:name.json", async (req, res) => {
    const name = req.params.name;
    if (!Object.hasOwn(intents, name)) {
      res.status(404).json({ error: "unknown_tool" });
      return;
    }
    catalog ??= describe(origin);
    const tool = (await catalog).tools.find((t) => t.name === name);
    if (!tool) {
      res.sendStatus(503);
      return;
    }
    res.json({
      ...tool,
      rest: {
        method: "POST",
        url: origin + "/api/" + name,
        body: tool.example.params.arguments,
      },
    });
  });
  app.get("/openapi.json", async (_, res) => {
    try {
      catalog ??= describe(origin);
      const { tools } = await catalog;
      const paths = Object.fromEntries(
        tools.map((t) => [
          "/api/" + t.name,
          {
            post: {
              operationId: t.name,
              summary: t.title,
              description: t.description,
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: t.inputSchema,
                    example: t.example.params.arguments,
                  },
                },
              },
              responses: {
                "200": {
                  description: "Calculation, assumptions and citation",
                  content: { "application/json": { schema: t.outputSchema } },
                },
                "400": {
                  description:
                    "Invalid input. Check the message for an example.",
                },
                "429": {
                  description: "Request limit reached",
                  headers: { "Retry-After": { schema: { type: "integer" } } },
                },
              },
            },
          },
        ]),
      );
      res.json({
        openapi: "3.1.0",
        info: { title: "Calculator MCP REST API", version },
        servers: [{ url: origin }],
        paths,
      });
    } catch (e) {
      catalog = undefined;
      throw e;
    }
  });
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
          "> Thirteen read-only calculators. No account or API key. Use an MCP client over Streamable HTTP at " +
            origin +
            "/mcp. Initialize before calling tools. Never send personal identifiers.",
          "",
          "## Connect",
          "1. Add a remote MCP server named Calculator MCP with no authentication.",
          "2. Set the URL to " + origin + "/mcp and initialize the session.",
          "3. Run tools/list, then tools/call with debt_yield, net_operating_income 120000 and loan_amount 1500000. Expect 8%.",
          "- [Client setup](" + origin + "/#connect)",
          "- [Registry manifest](" + origin + "/server.json)",
          "- [Server card](" + origin + "/.well-known/mcp/server-card.json)",
          "## Start here",
          "- [Compact tool index](" +
            origin +
            "/agents/tools.json). Choose by intent, then fetch just the matching schema.",
          "- [Plugin, skill, Python, JavaScript and workflows](https://github.com/rizwantedx-dot/calculator-mcp-server/tree/main/integrations)",
          "- [REST API](" +
            origin +
            "/openapi.json). POST JSON arguments directly to /api/{tool_name} without an MCP session.",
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

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { makeServer } from "./mcp-server.js";

// Protocol frames exclusively on stdout. This entry point opens no port or database.
process.env.CALCULATOR_STDIO = "1";
await makeServer().connect(new StdioServerTransport());

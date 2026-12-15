import { z } from "zod";
import {
  CallToolRequestSchema,
  type CallToolResult,
  type ToolAnnotations,
} from "@modelcontextprotocol/sdk/types.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { examples } from "./examples.js";
import { error } from "./envelope.js";

export const outcomes: Record<string, string> = {
  west_virginia_paycheck: "48367.90 USD annually",
  new_jersey_paycheck: "48180.35 USD annually",
  claude_token_cost: "0.06 USD",
  debt_yield: "8% yield, 75% LTV",
  blended_rate: "6%",
  square_foot_price: "200 USD per square foot",
  roof_square_footage: "45 bundles",
  ohio_sales_tax: "270 USD total",
  ohio_sales_tax_reverse: "100 USD before tax",
  lease_vs_buy_car: "buying saves 1543.14 USD",
  boat_shipping_estimate: "515 to 772 USD",
  maryland_paycheck: "1906.26 USD biweekly",
  kentucky_paycheck: "802.68 USD weekly",
};
const suggestions: Record<string, unknown> = {
  purchase_date: "2026-11-01",
  tax_year: 2026,
  zip: "43215",
  hours_per_week: 40,
  county: "Franklin",
  pay_frequency: "weekly",
  interest_rate_percent: 5,
  amortization_years: 30,
  refinance_rate_percent: 5,
  refinance_term_years: 15,
  occupational_tax_percent: 2.2,
};
function explain(issue: z.core.$ZodIssue, example: Record<string, unknown>) {
  const field = issue.path.join(".") || "arguments";
  if (issue.code === "unrecognized_keys")
    return (
      field +
      " has unsupported fields (" +
      issue.keys.slice(0, 3).join(", ") +
      "). Use only the listed keys. Example: " +
      JSON.stringify(example)
    );
  let sample: unknown = example;
  for (const k of issue.path)
    sample =
      sample && typeof sample === "object"
        ? Reflect.get(sample, typeof k === "number" ? 0 : k)
        : undefined;
  const option = issue.code === "invalid_value" ? issue.values[0] : undefined;
  sample ??=
    option ??
    suggestions[String(issue.path.at(-1))] ??
    (issue.code === "invalid_type" && issue.expected === "string" ? "USD" : 1);
  return field + ": " + issue.message + ". Example: " + JSON.stringify(sample);
}
export class Calculators {
  readonly handlers = new Map<string, (args: unknown) => CallToolResult>();
  registerTool<I extends z.ZodObject, O extends z.ZodRawShape>(
    name: keyof typeof examples,
    config: {
      title: string;
      description: string;
      annotations: ToolAnnotations;
      inputSchema: I;
      outputSchema: O;
    },
    fn: (args: z.output<I>) => CallToolResult,
  ) {
    const example = examples[name];
    const output = z.object(config.outputSchema);
    this.handlers.set(name, (args) => {
      const parsed = config.inputSchema.safeParse(args);
      if (!parsed.success)
        return error(
          parsed.error.issues
            .slice(0, 4)
            .map((i) => explain(i, example))
            .join(" "),
        );
      const response = fn(parsed.data);
      if (response.isError) {
        const message = String(
          response._meta?.question ?? "Check the tool fields.",
        );
        return error(
          message + " Example arguments: " + JSON.stringify(example),
          String(response._meta?.code ?? "invalid_input"),
        );
      }
      if (!output.safeParse(response.structuredContent).success)
        return error(
          "The calculator returned an unexpected result.",
          "internal_error",
        );
      return response;
    });
    this.binders.push((server) =>
      server.registerTool(
        name,
        {
          ...config,
          description:
            config.description +
            " Example: " +
            JSON.stringify(example) +
            " → " +
            outcomes[name] +
            ".",
          inputSchema: config.inputSchema.meta({
            examples: [example],
          }) as z.ZodObject,
        },
        async (args) => this.run(name, args),
      ),
    );
  }
  private binders: ((server: McpServer) => void)[] = [];
  run(name: string, args: unknown): CallToolResult {
    return (
      this.handlers.get(name)?.(args) ??
      error(
        "Unknown tool name. Use tools/list, for example debt_yield.",
        "unknown_tool",
      )
    );
  }
  bind(server: McpServer, report?: (name: string, status: string) => void) {
    for (const bind of this.binders) bind(server);
    // Use the same validation and output contract for REST, HTTP MCP and stdio.
    server.server.setRequestHandler(CallToolRequestSchema, (req) => {
      const r = this.run(req.params.name, req.params.arguments ?? {});
      report?.(
        req.params.name,
        r.isError ? String(r._meta?.code ?? "invalid_input") : "success",
      );
      return r;
    });
  }
}

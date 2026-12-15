import { periods, fresh, zipAreas } from "./coverage.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { guides, methodURL } from "./catalog.js";
import ohio from "./data/ohio.json" with { type: "json" };
import routes from "./data/boats.json" with { type: "json" };
import metros from "./data/metros.json" with { type: "json" };

export const questions: Record<string, string> = {
  west_virginia_paycheck:
    "Estimate 2026 annual take-home for a single West Virginia resident earning $60,000 with one exemption and 52 weeks of Charleston fees.",
  new_jersey_paycheck:
    "Estimate 2026 annual take-home for a single New Jersey private employee earning $60,000 with one personal exemption.",
  claude_token_cost:
    "Estimate standard Claude Sonnet 4.6 cost for 10,000 uncached input and 2,000 output tokens.",
  ohio_sales_tax:
    "How much tax was added to $250 in Ohio ZIP 43215 on November 1, 2026?",
  ohio_sales_tax_reverse:
    "How much tax was already included in a $108 Franklin County, Ohio receipt on November 1, 2026?",
  maryland_paycheck:
    "Estimate biweekly take-home pay in 2026 for a single Baltimore City resident earning $65,000 annually with no allowances or deductions.",
  kentucky_paycheck:
    "Estimate weekly pay in 2026 on $52,000 annually in Kentucky. Assume single, no deductions and a confirmed combined local tax of 1%.",
  boat_shipping_estimate:
    "What is the October–March estimate for a 24 ft center console, 8.5 ft beam, on a carrier trailer from Miami, FL to Tampa, FL?",
  lease_vs_buy_car:
    "Compare a $375 monthly lease with $2,000 down for 36 months to buying for $30,000 with $3,000 down at 5% APR for 60 months. Assume $19,000 resale at 36 months.",
  roof_square_footage:
    "How many shingle bundles for a 40 by 30 foot roof footprint including overhangs, at 6:12 pitch with 10% waste and 3 bundles per square?",
  square_foot_price:
    "What is $360,000 for 1,800 square feet per square foot? Compare with Houston, TX.",
  debt_yield:
    "What is debt yield on $120,000 annual NOI and a $1.5 million loan?",
  blended_rate:
    "What is my blended rate for $200,000 at 5% and $100,000 at 8%?",
};
const prompt = (text: string) => ({
  messages: [
    { role: "user" as const, content: { type: "text" as const, text } },
  ],
});
export function registerAssistant(server: McpServer) {
  server.registerPrompt(
    "calculator_example",
    {
      title: "Try a worked example",
      description: "Choose a calculator to run an example with sample numbers.",
      argsSchema: { calculator: z.enum(Object.keys(guides)) },
    },
    ({ calculator }) =>
      prompt(
        questions[calculator] +
          " Show the calculation, assumptions and method link.",
      ),
  );
  server.registerPrompt(
    "compare_scenarios",
    {
      title: "Compare two options",
      description: "Compare two versions of the same calculation side by side.",
      argsSchema: {
        first: z
          .string()
          .trim()
          .min(1)
          .max(600)
          .describe("Original scenario with units"),
        second: z
          .string()
          .trim()
          .min(1)
          .max(600)
          .describe("Alternative or changed input"),
      },
    },
    ({ first, second }) =>
      prompt(
        "Compare these two scenarios using the same Calculator MCP tool. Keep other assumptions and units identical. Ask for any missing essential inputs together. Show both results, absolute difference and material limitations.\nA: " +
          first +
          "\nB: " +
          second,
      ),
  );
  for (const [
    id,
    [title, formula, example, limits, ...sources],
  ] of Object.entries(guides)) {
    server.registerResource(
      id,
      methodURL(id),
      {
        title,
        description: "Method, example and limits for " + title,
        mimeType: "text/plain",
      },
      (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: "text/plain",
            text: [title, formula, example, limits, ...sources].join("\n\n"),
          },
        ],
      }),
    );
  }
  server.registerResource(
    "coverage",
    "calculator://coverage/catalog",
    {
      title: "Supported locations, dates and routes",
      mimeType: "application/json",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify({
            ohio: {
              from: periods[0].from,
              zip_area_count: Object.keys(zipAreas).length,
              through: periods[periods.length - 1].through,
              districts: Object.keys(ohio),
            },
            payroll: {
              states: ["Maryland", "Kentucky", "West Virginia", "New Jersey"],
              single_only: ["West Virginia", "New Jersey"],
              years: [2026],
              maximum_annual_wages: 200000,
            },
            boats: {
              review_through: fresh.boatThrough,
              routes: routes.map((r) => r.route),
            },
            benchmarks: {
              month: fresh.metroMonth,
              review_through: fresh.metroThrough,
              metros: Object.keys(metros),
            },
          }),
        },
      ],
    }),
  );
}

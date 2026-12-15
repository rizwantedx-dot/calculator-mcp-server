import { registerAdditions } from "./additions.js";
import { Calculators } from "./tools.js";
import { fresh, metroLabel } from "./coverage.js";
import { registerAssistant } from "./assistant.js";
import { brand, version, publicOrigin } from "./catalog.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as calc from "./calc.js";

import {
  answer,
  annotations,
  common,
  money,
  error,
  today,
} from "./envelope.js";
import { registerExtra } from "./extra.js";
import { registerPayroll } from "./payroll.js";
import metros from "./data/metros.json" with { type: "json" };
const n = z.number();
const dimension = n.min(0.01).max(100000);
export function makeServer(report?: (name: string, status: string) => void) {
  const server = new McpServer(
    {
      name: "calculator-mcp",
      title: brand,
      version,
      websiteUrl:
        process.env.CALCULATOR_STDIO === "1" && !process.env.PUBLIC_ORIGIN
          ? "https://github.com/rizwantedx-dot/calculator-mcp-server"
          : publicOrigin(),
    },
    {
      instructions:
        "Use details already given. Ask one short question for missing essentials together. Never guess a tax location, rate or boat profile. USD amounts are numbers without symbols. Percentages use 5 for 5%. Lead with the summary, then explain relevant assumptions. Cite the method and underlying rate source when useful. For comparisons run the same tool once per scenario with matching units.",
    },
  );
  registerAssistant(server);
  calculators.bind(server, report);
  return server;
}
function createCalculators() {
  const server = new Calculators();
  server.registerTool(
    "debt_yield",
    {
      title: "Debt Yield Calculator",
      annotations,
      description:
        "Calculate commercial loan debt yield from annual net operating income and loan balance. Include property value for LTV, target yield for loan sizing, or APR and years for DSCR.",
      inputSchema: z.strictObject({
        net_operating_income: money.describe("Annual NOI, USD"),
        loan_amount: money.describe("Loan balance, USD"),
        min_debt_yield_percent: n
          .min(0.01)
          .max(100)
          .optional()
          .describe("Target debt yield for maximum loan sizing"),
        interest_rate_percent: n
          .min(0)
          .max(100)
          .optional()
          .describe("Fixed nominal annual percent for DSCR"),
        amortization_years: n
          .int()
          .min(1)
          .max(60)
          .optional()
          .describe("Years of monthly amortization for DSCR"),
        property_value: money.optional().describe("Property value, USD"),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          annual_debt_service: n.optional(),
          dscr: n.optional(),
          max_loan_by_yield: n.optional(),
          debt_yield_percent: n,
          ltv_percent: n.optional(),
        }),
      },
    },
    (x) =>
      (x.interest_rate_percent === undefined) !==
      (x.amortization_years === undefined)
        ? error(
            "Provide both the interest rate and amortization years for DSCR.",
          )
        : answer(
            "debt_yield",
            "Debt Yield Calculator",
            "debtyieldcalculation.com",
            calc.debt(
              x.net_operating_income,
              x.loan_amount,
              x.property_value,
              x.min_debt_yield_percent,
              x.interest_rate_percent,
              x.amortization_years,
            ),
            [
              "NOI is annual.",
              ...(x.amortization_years
                ? ["Level monthly principal and interest payments."]
                : []),
            ],
          ),
  );

  server.registerTool(
    "blended_rate",
    {
      title: "Blended Rate Calculator",
      annotations,
      description:
        "Calculate the balance-weighted annual interest rate and simple annual interest for two to ten loans.",
      inputSchema: z.strictObject({
        refinance_term_years: n
          .int()
          .min(1)
          .max(60)
          .optional()
          .describe(
            "Years for a fixed monthly refinance payment. Requires a proposed rate.",
          ),
        refinance_rate_percent: n
          .min(0)
          .max(100)
          .optional()
          .describe("Compare a proposed rate on the same balance before fees"),
        loans: z
          .array(
            z.strictObject({
              balance: money.describe("Outstanding USD"),
              rate_percent: n
                .min(0)
                .max(100)
                .describe("Annual percent, 5 means 5%"),
            }),
          )
          .min(2)
          .max(10),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          total_balance: n,
          blended_rate_percent: n,
          annual_interest: n,
          refinance_monthly_payment: n.optional(),
          refinance_annual_interest: n.optional(),
          annual_interest_savings: n.optional(),
        }),
      },
    },
    (x) =>
      x.refinance_term_years && x.refinance_rate_percent === undefined
        ? error("What annual refinance rate should I use?")
        : answer(
            "blended_rate",
            "Blended Rate Calculator",
            "blendedratecalculator.net",
            calc.blended(
              x.loans,
              x.refinance_rate_percent,
              x.refinance_term_years,
            ),
            [
              "Balances and rates stay constant. Interest excludes compounding and fees. Negative savings mean higher interest.",
            ],
          ),
  );

  server.registerTool(
    "square_foot_price",
    {
      title: "Square Foot Price Calculator",
      annotations,
      description:
        "Give area in square feet or square meters. Divide total price by area or estimate total property price from a unit price. Optional dated US metro listing benchmarks.",
      inputSchema: z.strictObject({
        mode: z
          .enum(["price_per_sq_ft", "total_price"])
          .optional()
          .describe("What to calculate. Inferred when one price is given."),
        area_sq_ft: n
          .min(0.01)
          .max(1e9)
          .optional()
          .describe("Livable area in square feet. Provide one area unit only."),
        area_sq_m: n.min(0.01).max(90000000).optional(),
        total_price: money.optional(),
        price_per_sq_ft: money.max(1e6).optional(),
        city: z.string().trim().min(1).max(100).optional(),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          total_price: n,
          price_per_sq_ft: n,
          area_sq_ft: n,
          area_sq_m: n.optional(),
          price_per_sq_m: n.optional(),
          city_benchmark_per_sq_ft: n.optional(),
          benchmark_date: z.string().optional(),
          benchmark_metro: z.string().optional(),
        }),
      },
    },
    (x) => {
      const reverse = x.mode
        ? x.mode === "total_price"
        : x.price_per_sq_ft !== undefined;
      const input = reverse ? x.price_per_sq_ft : x.total_price;
      if (
        input === undefined ||
        (reverse ? x.total_price : x.price_per_sq_ft) !== undefined
      )
        return error(
          x.mode
            ? reverse
              ? "What is the price per square foot? Leave the total blank."
              : "What is the total property price? Leave the unit price blank."
            : "Please give either the total property price or the price per square foot, but not both.",
        );
      if ((x.area_sq_m === undefined) === (x.area_sq_ft === undefined))
        return error(
          "Supply exactly one area in square feet or square meters.",
        );
      const area = x.area_sq_ft ?? calc.fromMeters(x.area_sq_m!);
      const price = calc.price(area, input, reverse);
      const basic = {
        ...price,
        area_sq_ft: Number(area.toFixed(6)),
        ...(x.area_sq_m ? calc.metric(area, price.total_price) : {}),
      };
      const norm = (v: string) => v.toLowerCase().replace(/[^a-z]/g, "");
      const metro =
        x.city && today() <= fresh.metroThrough
          ? Object.keys(metros).find(
              (m) =>
                norm(m) === norm(x.city!) ||
                norm(m.split(",")[0]) === norm(x.city!),
            )
          : undefined;
      const result = metro
        ? {
            ...basic,
            city_benchmark_per_sq_ft: metros[metro as keyof typeof metros],
            benchmark_date: fresh.metroMonth,
            benchmark_metro: metro,
          }
        : basic;
      return answer(
        "square_foot_price",
        "Square Foot Price Calculator",
        "squarefootpricecalculator.com/",
        result,
        metro
          ? [
              metro +
                " metro median listing price, " +
                metroLabel +
                ". Not an appraisal.",
            ]
          : x.city
            ? ["City benchmark unavailable. Arithmetic only."]
            : [],
        metro
          ? {
              name: "Square Foot Price Calculator metro listing data",
              date: fresh.metroMonth,
              updated: fresh.checked,
              url: "https://www.squarefootpricecalculator.com/methodology/",
            }
          : undefined,
      );
    },
  );

  server.registerTool(
    "roof_square_footage",
    {
      title: "Roof Square Footage Calculator",
      annotations,
      description:
        "Estimate roof area, roofing squares and whole shingle bundles for a simple uniform pitch. Use overall dimensions or add uniform overhang separately.",
      inputSchema: z.strictObject({
        length_ft: dimension.describe(
          "Length in feet, excluding separately supplied overhangs",
        ),
        width_ft: dimension.describe(
          "Width in feet, excluding separately supplied overhangs",
        ),
        overhang_ft: n
          .min(0)
          .max(50)
          .optional()
          .describe(
            "Uniform extension on each of four sides in feet. Omit if included in dimensions.",
          ),
        pitch: z
          .string()
          .regex(/^(?:[0-9]|1[0-9]|2[0-4])\s*[/:]\s*12$/)
          .optional()
          .describe("Rise over 12, such as 6:12 or 6/12. Defaults to 6/12."),
        waste_percent: n
          .min(0)
          .max(30)
          .optional()
          .describe("Extra material, defaults to 10%"),
        bundles_per_square: n
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Default 3 bundles per 100 square feet"),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          footprint_sq_ft: n,
          pitch_factor: n,
          roof_area_sq_ft: n,
          roofing_squares: n,
          squares_with_waste: n,
          bundle_estimate: n.int(),
        }),
      },
    },
    (x) => {
      const pitch = x.pitch?.replace(/\s/g, "").replace(":", "/") ?? "6/12",
        waste = x.waste_percent ?? 10,
        bundles = x.bundles_per_square ?? 3;
      return answer(
        "roof_square_footage",
        "Roof Square Footage Calculator",
        "roofsquarefootagecalculator.com",
        calc.roof(
          x.length_ft,
          x.width_ft,
          parseInt(pitch, 10),
          waste,
          bundles,
          x.overhang_ft,
        ),
        [
          "Uniform " +
            pitch +
            " pitch. " +
            (x.overhang_ft
              ? x.overhang_ft + " ft added per side."
              : "Dimensions include overhangs."),
          waste + "% waste and " + bundles + " bundles per square.",
        ],
      );
    },
  );

  registerExtra(server);
  registerPayroll(server);
  registerAdditions(server);
  return server;
}

export const calculators = createCalculators();

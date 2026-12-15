import { z } from "zod";
import { Decimal as D } from "decimal.js";
import type { Calculators } from "./tools.js";
import { annotations, common, answer, error, today } from "./envelope.js";
import { tax, frequency, status, federal } from "./payroll.js";
import { newSources } from "./sources.js";
const n = z.number();
const reviewed = "2026-12-15";
const base = {
  gross_pay: n
    .min(20000)
    .max(200000)
    .multipleOf(0.01)
    .describe("Annual gross USD, one job. Model range $20,000 to $200,000."),
  pay_frequency: z.enum([
    "annual",
    "monthly",
    "semimonthly",
    "biweekly",
    "weekly",
  ]),
  tax_year: n.int().optional().describe("2026 only"),
  filing_status: z.enum(["single"]).default("single"),
};
const wv = z.strictObject({
  ...base,
  allowances: n
    .int()
    .min(0)
    .max(10)
    .describe("Confirmed number of $2,000 WV exemptions, e.g. 1"),
  charleston_weeks: n
    .int()
    .min(0)
    .max(52)
    .describe(
      "Weeks subject to Charleston city service fee. Enter 0 if no local fee applies. Other city fees excluded.",
    ),
});
const nj = z.strictObject({
  ...base,
  personal_exemption: z
    .enum(["self", "none"])
    .describe("self for one $1,000 NJ exemption, none for no exemption"),
});
const output = {
  ...common,
  result: z.object({
    gross_annual: n,
    net_annual: n,
    net_per_period: n,
    federal_tax: n,
    social_security: n,
    medicare: n,
    state_tax: n,
    city_service_fee: n,
    unemployment_workforce: n,
    disability: n,
    family_leave: n,
    tax_year: n,
  }),
};
function pay(x: z.infer<typeof wv> | z.infer<typeof nj>) {
  if ((x.tax_year ?? Number(today().slice(0, 4))) !== 2026)
    return error("tax_year must be 2026.", "unsupported_year");
  const gross = new D(x.gross_pay);
  const [deduction, ...ends] = status.single;
  const fed = tax(gross.minus(deduction), ends, [10, 12, 22, 24]);
  const ss = tax(D.min(184500, gross), [], [6.2]),
    med = tax(gross, [], [1.45]);
  const west = "charleston_weeks" in x;
  const state = west
    ? tax(
        gross.minus(x.allowances * 2000),
        [10000, 25000, 40000, 60000],
        [2.11, 2.81, 3.16, 4.22, 4.58],
      )
    : tax(
        gross.minus(x.personal_exemption === "self" ? 1000 : 0),
        [20000, 35000, 40000, 75000],
        [1.4, 1.75, 3.5, 5.525, 6.37],
      );
  const local = new D(west ? x.charleston_weeks * 3 : 0);
  const ui = west ? new D(0) : tax(D.min(gross, 44800), [], [0.425]);
  const di = west ? new D(0) : tax(D.min(gross, 171100), [], [0.19]);
  const leave = west ? new D(0) : tax(D.min(gross, 171100), [], [0.23]);
  const net = gross.minus(D.sum(fed, ss, med, state, local, ui, di, leave));
  const period = net.div(frequency[x.pay_frequency]).toDP(2);
  const key = west ? "west_virginia_paycheck" : "new_jersey_paycheck";
  const [url, ...other] = newSources[key];
  return answer(
    key,
    west ? "West Virginia paycheck" : "New Jersey paycheck",
    west
      ? "wvpaycheckcalculator.com/"
      : "calculatormcp.store/tools/new-jersey-paycheck",
    {
      gross_annual: +gross,
      net_annual: +net,
      net_per_period: +period,
      federal_tax: +fed,
      social_security: +ss,
      medicare: +med,
      state_tax: +state,
      city_service_fee: +local,
      unemployment_workforce: +ui,
      disability: +di,
      family_leave: +leave,
      tax_year: 2026,
    },
    [
      "Annual tax estimate for a single full-year resident under 65 with one regular job, no credits, benefits or extra deductions. Actual payroll withholding varies. All taxes shown are annual.",
      west
        ? x.allowances +
          " WV exemptions. Charleston fee applies for " +
          x.charleston_weeks +
          " weeks at $3. Other municipal fees excluded."
        : "Regular private NJ employment. State exemption $" +
          (x.personal_exemption === "self" ? 1000 : 0) +
          ". Includes worker UI, workforce, disability and family leave. Excludes special plans and local fees.",
    ],
    {
      name: west
        ? "West Virginia Tax Division and City of Charleston"
        : "New Jersey Treasury and Department of Labor",
      date: "2026-01-01",
      updated: reviewed,
      url,
      other: [...other, ...federal],
    },
    "Estimated " + x.pay_frequency + " take-home $" + period.toFixed(2) + ".",
  );
}
const counts = n.int().min(0).max(1e12);
const prices = {
  "claude-haiku-4-5": [1, 5, 1.25, 2, 0.1],
  "claude-sonnet-4-6": [3, 15, 3.75, 6, 0.3],
  "claude-opus-4-6": [5, 25, 6.25, 10, 0.5],
};
export function registerAdditions(server: Calculators) {
  server.registerTool(
    "west_virginia_paycheck",
    {
      title: "West Virginia Paycheck",
      annotations,
      description:
        "Estimate 2026 take-home for single residents. Confirm exemptions and weeks subject to Charleston fees.",
      inputSchema: wv,
      outputSchema: output,
    },
    pay,
  );
  server.registerTool(
    "new_jersey_paycheck",
    {
      title: "New Jersey Paycheck",
      annotations,
      description:
        "Estimate 2026 single NJ resident net wages including state worker contributions. Regular private employment only.",
      inputSchema: nj,
      outputSchema: output,
    },
    pay,
  );
  server.registerTool(
    "claude_token_cost",
    {
      title: "Claude Token Cost",
      annotations,
      description:
        "Estimate standard direct Claude API cost in USD across requests using disjoint token counts. Exclude subscriptions. Send counts only.",
      inputSchema: z.strictObject({
        model: z.enum([
          "claude-haiku-4-5",
          "claude-sonnet-4-6",
          "claude-opus-4-6",
        ]),
        input_tokens: counts.describe(
          "Uncached input only, excluding cache reads and writes",
        ),
        output_tokens: counts,
        cache_write_5m_tokens: counts.default(0),
        cache_write_1h_tokens: counts.default(0),
        cache_read_tokens: counts.default(0),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          model: z.string(),
          input_cost: n,
          output_cost: n,
          cache_write_cost: n,
          cache_read_cost: n,
          total_cost: n,
        }),
      },
    },
    (x) => {
      const amounts = [
        x.input_tokens,
        x.output_tokens,
        x.cache_write_5m_tokens,
        x.cache_write_1h_tokens,
        x.cache_read_tokens,
      ].map((v, i) => new D(v).mul(prices[x.model][i]).div(1e6));
      const [input, out, short, long, read] = amounts,
        total = D.sum(...amounts);
      return answer(
        "claude_token_cost",
        "Claude token cost",
        "calculatormcp.store/tools/claude-token-cost",
        {
          model: x.model,
          input_cost: +input,
          output_cost: +out,
          cache_write_cost: +short.plus(long),
          cache_read_cost: +read,
          total_cost: +total,
        },
        [
          "Standard USD per million tokens for input, output, 5-minute writes, 1-hour writes and reads respectively: " +
            prices[x.model].join(", ") +
            ". Disjoint counts. No batch discount, region premium, tool fees or taxes.",
        ],
        {
          url: newSources.claude_token_cost[0],
          date: reviewed,
          updated: reviewed,
          name: "Anthropic API pricing snapshot",
        },
        "Estimated standard API cost at 15 Dec 2026 prices $" +
          total.toFixed() +
          ".",
      );
    },
  );
}

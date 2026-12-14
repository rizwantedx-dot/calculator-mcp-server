import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Decimal as D } from "decimal.js";
import {
  common,
  answer,
  annotations,
  error,
  money,
  today,
} from "./envelope.js";

const frequency = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
  annual: 1,
};
const status = {
  single: [16100, 12400, 50400, 105700],
  married_joint: [32200, 24800, 100800, 211400],
  head_of_household: [24150, 17700, 67450, 105700],
};
const counties: Record<string, number> = {
  Allegany: 3.2,
  "Anne Arundel": 0,
  "Baltimore County": 3.2,
  "Baltimore City": 3.2,
  Calvert: 3.2,
  Caroline: 3.2,
  Carroll: 3.03,
  Cecil: 2.74,
  Charles: 3.03,
  Dorchester: 3.3,
  Frederick: 0,
  Garrett: 2.65,
  Harford: 3.06,
  Howard: 3.2,
  Kent: 3.3,
  Montgomery: 3.2,
  "Prince George's": 3.2,
  "Queen Anne's": 3.2,
  "St. Mary's": 3.2,
  Somerset: 3.2,
  Talbot: 2.4,
  Washington: 2.95,
  Wicomico: 3.2,
  Worcester: 2.25,
};
const mdUrl =
  "https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf";
const kyUrl = "https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf";
const federal = [
  "https://www.irs.gov/instructions/i1040c",
  "https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers",
  "https://www.irs.gov/instructions/i1040sh",
];
function tax(base: D, ends: number[], rates: number[]) {
  let total = new D(0),
    start = 0;
  for (const [i, rate] of rates.entries()) {
    const upper = ends[i] ?? Infinity;
    total = total.plus(
      D.max(0, D.min(base, upper).minus(start)).mul(rate).div(100),
    );
    start = upper;
  }
  return total.toDP(2);
}
const n = z.number();
const shared = {
  gross_pay: money.describe("Gross USD in income_frequency, before deductions"),
  income_frequency: z
    .enum(["annual", "monthly", "semimonthly", "biweekly", "weekly", "hourly"])
    .default("annual"),
  pay_frequency: z
    .enum(["annual", "monthly", "semimonthly", "biweekly", "weekly"])
    .describe("Desired take-home interval"),
  hours_per_week: n
    .min(1)
    .max(80)
    .optional()
    .describe("Hourly only. Default 40 regular hours."),
  filing_status: z
    .enum(["single", "married_joint", "head_of_household"])
    .default("single"),
  tax_year: n.int().optional().describe("2026 only. Defaults to current year."),
  pre_tax_deductions: z
    .number()
    .min(0)
    .max(1e10)
    .multipleOf(0.01)
    .default(0)
    .describe(
      "Annual traditional retirement deferral. Reduces income tax wages only.",
    ),
};
const md = z.strictObject({
  ...shared,
  county: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .describe("Maryland residence county or Baltimore City"),
  allowances: n.int().min(0).max(20).default(0),
});
const ky = z.strictObject({
  ...shared,
  occupational_tax_percent: n
    .min(0)
    .max(20)
    .optional()
    .describe(
      "Confirmed combined local percent on gross wages. Use zero only if confirmed exempt.",
    ),
});
const fields = {
  gross_annual: n,
  federal_tax: n,
  social_security: n,
  medicare: n,
  net_annual: n,
  net_per_period: n,
  effective_rate_percent: n,
  tax_year: n,
};
function paycheck(x: z.infer<typeof md> | z.infer<typeof ky>) {
  if ((x.tax_year ?? Number(today().slice(0, 4))) !== 2026)
    return error("Only 2026 is supported.", "unsupported_year");
  if (x.hours_per_week !== undefined && x.income_frequency !== "hourly")
    return error("Use hours_per_week only for hourly wages.");
  const hours = x.hours_per_week ?? 40;
  const gross = new D(x.gross_pay)
    .mul(
      x.income_frequency === "hourly"
        ? 52 * hours
        : frequency[x.income_frequency],
    )
    .toDP(2);
  if (gross.gt(200000) || gross.lte(x.pre_tax_deductions))
    return error(
      "Annual wages must exceed deductions and cannot exceed $200,000 in this model.",
    );
  const wages = gross.minus(x.pre_tax_deductions);
  const [deduction, ...ends] = status[x.filing_status];
  const fed = tax(wages.minus(deduction), ends, [10, 12, 22, 24]);
  const ss = tax(D.min(184500, gross), [], [6.2]),
    med = tax(gross, [], [1.45]);
  const periods = frequency[x.pay_frequency];
  const assumptions = [
    "2026 annualized estimate for one job, " +
      x.filing_status.replaceAll("_", " ") +
      ". No credits, other household income or extra withholding.",
    "Annual gross $" +
      gross.toFixed(2) +
      ", retirement deductions $" +
      x.pre_tax_deductions +
      " before income tax only. " +
      periods +
      " equal periods. Tax totals are annual. Actual withholding varies.",
  ];
  if (x.income_frequency === "hourly")
    assumptions.push(
      hours +
        " straight-time hours per week for 52 weeks. No overtime premium.",
    );
  let state: D, local: D;
  const isMD = "county" in x;
  if (isMD) {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/ county$/, "")
        .replace(/[^a-z]/g, "");
    if (x.county.toLowerCase() === "baltimore")
      return error(
        "Do you live in Baltimore City or Baltimore County?",
        "ambiguous_location",
      );
    const county = Object.keys(counties).find(
      (k) => norm(k) === norm(x.county),
    );
    if (!county)
      return error(
        "Supply a Maryland county or Baltimore City.",
        "unknown_county",
      );
    const single = x.filing_status === "single";
    const taxable = D.max(0, wages.minus(3400 + 3200 * x.allowances));
    state = tax(
      taxable,
      [
        1000,
        2000,
        3000,
        ...(single ? [100000, 125000, 150000] : [150000, 175000, 225000]),
      ],
      [2, 3, 4, 4.75, 5, 5.25, 5.5],
    );
    local =
      county === "Anne Arundel"
        ? tax(taxable, [single ? 50000 : 75000], [2.7, 2.94])
        : county === "Frederick"
          ? tax(
              taxable,
              [25000, single ? 50000 : 100000, single ? 150000 : 250000],
              [2.25, 2.75, 2.96, 3.2],
            )
          : tax(taxable, [], [counties[county]]);
    assumptions.push(
      county +
        " resident, " +
        x.allowances +
        " MW507 allowances. Uses graduated estimates and $3,400 payroll deduction. No 2026 FAMLI contribution.",
    );
  } else {
    if (x.occupational_tax_percent === undefined)
      return error(
        "What combined local occupational tax percentage applies to your gross wages? Use 0 only if you confirmed no local tax applies.",
        "missing_rate",
      );
    state = tax(wages.minus(3360), [], [3.5]);
    local = tax(gross, [], [x.occupational_tax_percent]);
    assumptions.push(
      "Kentucky resident. Supplied combined local rate " +
        x.occupational_tax_percent +
        "% applies to all gross wages without caps or credits.",
    );
  }
  const taxes = fed.plus(ss).plus(med).plus(state).plus(local);
  const net = wages.minus(taxes);
  const period = (v: D) => v.div(periods).toDP(2).toNumber();
  const annual = {
    gross_annual: gross.toNumber(),
    federal_tax: fed.toNumber(),
    social_security: ss.toNumber(),
    medicare: med.toNumber(),
    tax_year: 2026,
    net_annual: net.toNumber(),
    net_per_period: period(net),
    effective_rate_percent: taxes.div(gross).mul(100).toDP(2).toNumber(),
    ...(isMD
      ? {
          maryland_tax: state.toNumber(),
          county_tax: local.toNumber(),
          famli: 0,
        }
      : { kentucky_tax: state.toNumber(), occupational_tax: local.toNumber() }),
  };
  const result = answer(
    isMD ? "maryland_paycheck" : "kentucky_paycheck",
    isMD ? "Maryland Paycheck" : "Kentucky Paycheck",
    isMD ? "marylandsalarycalculator.com/" : "kentuckypaycheckcalculator.com/",
    annual,
    assumptions,
    {
      name: isMD
        ? "Maryland Comptroller and IRS"
        : "Kentucky Department of Revenue and IRS",
      date: "2026-01-01",
      url: isMD ? mdUrl : kyUrl,
      other: isMD
        ? [
            ...federal,
            "https://help.nfc.usda.gov/bulletins/2026/1783003892.htm",
            "https://paidleave.maryland.gov/about-the-program/frequently-asked-questions/contributions/",
          ]
        : federal,
    },
    "Estimated take-home " +
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(period(net)) +
      " " +
      {
        weekly: "per week",
        biweekly: "every two weeks",
        semimonthly: "twice a month",
        monthly: "per month",
        annual: "per year",
      }[x.pay_frequency] +
      ".",
  );
  result.structuredContent.breakdown = Object.entries({
    gross,
    federal: fed,
    "Social Security": ss,
    Medicare: med,
    state,
    local,
    retirement: new D(x.pre_tax_deductions),
    net,
  }).map(([label, v]) => ({
    label: x.pay_frequency + " " + label,
    value: period(v),
    unit: "USD",
  }));
  return result;
}
export function registerPayroll(server: McpServer) {
  server.registerTool(
    "maryland_paycheck",
    {
      annotations,
      title: "Maryland Take-Home Pay",
      description:
        "Estimate 2026 Maryland resident take-home pay for regular wages up to $200,000. Ask for county of residence and desired pay frequency. Annualized estimate only.",
      inputSchema: md,
      outputSchema: {
        ...common,
        result: z.object({
          ...fields,
          maryland_tax: n,
          county_tax: n,
          famli: n,
        }),
      },
    },
    paycheck,
  );
  server.registerTool(
    "kentucky_paycheck",
    {
      annotations,
      title: "Kentucky Take-Home Pay",
      description:
        "Estimate 2026 Kentucky resident take-home pay up to $200,000 using a user-confirmed flat local rate. Never assume zero local tax.",
      inputSchema: ky,
      outputSchema: {
        ...common,
        result: z.object({ ...fields, kentucky_tax: n, occupational_tax: n }),
      },
    },
    paycheck,
  );
}

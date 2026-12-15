import { brand, version, methodURL } from "./catalog.js";
import { z } from "zod";
export const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
export const money = z.number().min(0.01).max(1e10).multipleOf(0.01);
export const common = {
  tool: z.string(),
  summary: z.string(),
  citation: z.object({ title: z.string(), url: z.url(), version: z.string() }),
  breakdown: z.array(
    z.object({ label: z.string(), value: z.number(), unit: z.string() }),
  ),
  assumptions: z.array(z.string()),
  data_updated: z.string().nullable(),
  data_effective_date: z.string().nullable(),
  last_verified: z.iso.date(),
  calculation_version: z.string(),
  source_name: z.string(),
  source_url: z.url(),
  data_source: z.string().nullable(),
  data_source_url: z.url().nullable(),
  disclaimer: z.string(),
  sources: z.array(z.url()),
};
export function error(message: string, code = "invalid_input") {
  return {
    isError: true,
    _meta: { code, question: message },
    content: [{ type: "text" as const, text: code + ": " + message }],
  };
}
export function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York",
  }).format(new Date());
}
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
export function answer(
  tool: string,
  title: string,
  site: string,
  result: Record<string, number | string>,
  assumptions: string[],
  data?: {
    name: string;
    url: string;
    date: string;
    updated?: string;
    other?: string[];
  },
  headline?: string,
) {
  const source_url =
    "https://" +
    site +
    (tool === "ohio_sales_tax_reverse" ? "?mode=reverse&" : "?") +
    "utm_source=calculator-mcp&utm_medium=mcp&utm_campaign=" +
    tool;
  const breakdown = Object.entries(result).flatMap(([key, value]) => {
    if (typeof value !== "number") return [];
    const unit =
      key === "price_per_sq_m"
        ? "USD/m²"
        : key === "area_sq_m"
          ? "m²"
          : key === "dscr"
            ? "×"
            : key.endsWith("percent")
              ? "%"
              : key.includes("per_sq_ft")
                ? "USD/ft²"
                : key.endsWith("sq_ft")
                  ? "ft²"
                  : key.includes("squares")
                    ? "squares"
                    : key === "bundle_estimate"
                      ? "bundles"
                      : key === "pitch_factor" || key === "tax_year"
                        ? ""
                        : key === "distance_miles"
                          ? "mi"
                          : key.startsWith("per_mile")
                            ? "USD/mi"
                            : "USD";
    return [{ label: key.replaceAll("_", " "), value, unit }];
  });
  const disclaimer =
    "Planning estimate. Confirm inputs before relying on the result.";
  const lines = breakdown.map(
    ({ label, value, unit }) =>
      label +
      ": " +
      (unit.startsWith("USD")
        ? (tool === "claude_token_cost"
            ? "$" + value.toFixed(9).replace(/0+$/, "").replace(/\.$/, "")
            : usd.format(value)) + unit.slice(3)
        : value + unit),
  );
  const sources = data ? [data.url, ...(data.other ?? [])] : [];
  const citation = {
    title: brand + " — " + title,
    url: methodURL(tool),
    version,
  };
  const f = (key: string) => usd.format(Number(result[key]));
  const summaries: Record<string, () => string> = {
    debt_yield: () =>
      result.debt_yield_percent +
      "% debt yield." +
      (result.ltv_percent !== undefined
        ? " Loan-to-value is " + result.ltv_percent + "%."
        : ""),
    blended_rate: () =>
      result.blended_rate_percent +
      "% blended rate on " +
      f("total_balance") +
      ", or about " +
      f("annual_interest") +
      " per year in simple interest.",
    square_foot_price: () =>
      f("price_per_sq_ft") +
      " per square foot, " +
      f("total_price") +
      " total." +
      (result.benchmark_metro
        ? " " +
          result.benchmark_metro +
          " median listing price: " +
          f("city_benchmark_per_sq_ft") +
          " per square foot in " +
          result.benchmark_date +
          "."
        : ""),
    roof_square_footage: () =>
      result.bundle_estimate +
      " bundles including waste for " +
      result.roof_area_sq_ft +
      " square feet (" +
      result.roofing_squares +
      " roofing squares before waste).",
  };
  const summary = headline ?? summaries[tool]?.() ?? title;
  const text = [
    summary,
    ...lines,
    ...assumptions,
    disclaimer,
    data ? data.name + " · " + data.date : "Formula reviewed 2026-12-14",
    ...sources,
    "Method: [" + citation.title + "](" + citation.url + ")",
    "Full calculator: " + source_url,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    structuredContent: {
      tool,
      citation,
      summary,
      result,
      breakdown,
      assumptions,
      source_name: title,
      source_url,
      data_updated: data ? (data.updated ?? "2026-12-14") : null,
      data_effective_date: data?.date ?? null,
      last_verified: data?.updated ?? "2026-12-14",
      calculation_version: version,
      data_source: data?.name ?? null,
      data_source_url: data?.url ?? null,
      sources,
      disclaimer,
    },
    content: [{ type: "text" as const, text }],
  };
}

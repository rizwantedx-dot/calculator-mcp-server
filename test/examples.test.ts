import { fresh, periods, zipAreas } from "../src/coverage.js";
import { expect, test, beforeAll, afterAll, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { makeServer } from "../src/mcp-server.js";
import ohio from "../src/data/ohio.json" with { type: "json" };
import routes from "../src/data/boats.json" with { type: "json" };
import metros from "../src/data/metros.json" with { type: "json" };
const server = makeServer(),
  client = new Client({ name: "examples", version: "1" });
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T16:00:00Z"));
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  await client.listTools();
});
afterAll(async () => {
  vi.useRealTimers();
  await client.close();
  await server.close();
});
const run = (name: string, args: Record<string, unknown>) =>
  client.callTool({ name, arguments: args });
const lease = {
  car_price: 30000,
  lease_monthly_payment: 400,
  lease_down_payment: 0,
  term_months: 36,
  buy_down_payment: 0,
  loan_apr_percent: 0,
  loan_term_months: 60,
  residual_value: 19000,
};
const boat = {
  route: "miami-fl-to-tampa-fl",
  profile: "24 ft center console, 8.5 ft beam",
  season: "oct_mar",
};
const miami = routes.find((r) => r.route === boat.route)!.prices;
const examples: [string, Record<string, unknown>, Record<string, unknown>][] = [
  [
    "ohio_sales_tax",
    { county: "Franklin County", amount: 100, shipping: 0 },
    { tax: 8, total: 108 },
  ],
  [
    "ohio_sales_tax",
    { county: "wood", amount: 90, shipping: 10, transit: "TARTA" },
    { tax: 7.25, total: 107.25 },
  ],
  [
    "ohio_sales_tax",
    { county: "Warren", amount: 100, purchase_date: "2026-10-01" },
    { tax: 7.25 },
  ],
  [
    "ohio_sales_tax_reverse",
    { county: "Franklin", total: 108 },
    { pre_tax_amount: 100, tax: 8 },
  ],
  [
    "ohio_sales_tax_reverse",
    { county: "Hamilton", total: 10 },
    { pre_tax_amount: 9.28, tax: 0.72 },
  ],
  [
    "lease_vs_buy_car",
    lease,
    {
      remaining_loan: 12000,
      buy_equity_at_end: 7000,
      buy_total_cost: 11000,
      cheaper_option: "buy",
      difference: 3400,
    },
  ],
  [
    "lease_vs_buy_car",
    {
      ...lease,
      loan_term_months: 24,
      annual_miles: 15000,
      miles_limit: 12000,
      excess_mile_fee: 0.25,
    },
    { remaining_loan: 0, mileage_charge: 2250 },
  ],
  [
    "boat_shipping_estimate",
    boat,
    { distance_miles: 239, estimate_low: miami[4], estimate_high: miami[5] },
  ],
  [
    "boat_shipping_estimate",
    { ...boat, season: "apr_sep" },
    { estimate_low: miami[6], estimate_high: miami[7] },
  ],
  [
    "maryland_paycheck",
    { county: "Baltimore City", gross_pay: 65000, pay_frequency: "biweekly" },
    {
      county_tax: 1971.2,
      maryland_tax: 2873.5,
      social_security: 4030,
      medicare: 942.5,
      federal_tax: 5620,
      net_annual: 49562.8,
    },
  ],
  [
    "maryland_paycheck",
    { county: "Frederick", gross_pay: 28400, pay_frequency: "monthly" },
    { county_tax: 562.5 },
  ],
  [
    "kentucky_paycheck",
    {
      gross_pay: 25,
      income_frequency: "hourly",
      pay_frequency: "weekly",
      occupational_tax_percent: 1,
    },
    {
      gross_annual: 52000,
      kentucky_tax: 1702.4,
      occupational_tax: 520,
      federal_tax: 4060,
    },
  ],
  [
    "kentucky_paycheck",
    { gross_pay: 200000, pay_frequency: "annual", occupational_tax_percent: 0 },
    { social_security: 11439, medicare: 2900 },
  ],
  [
    "square_foot_price",
    {
      mode: "price_per_sq_ft",
      area_sq_ft: 1800,
      total_price: 360000,
      city: "Houston, TX",
    },
    { price_per_sq_ft: 200, city_benchmark_per_sq_ft: metros["Houston, TX"] },
  ],
  [
    "debt_yield",
    { net_operating_income: 1, loan_amount: 3 },
    { debt_yield_percent: 33.333333 },
  ],
  [
    "blended_rate",
    {
      loans: [
        { balance: 100, rate_percent: 0 },
        { balance: 100, rate_percent: 1 },
      ],
    },
    { annual_interest: 1, blended_rate_percent: 0.5 },
  ],
  [
    "roof_square_footage",
    { width_ft: 1, length_ft: 1, waste_percent: 0 },
    { bundle_estimate: 1 },
  ],
];
test.each(examples)(
  "%s calculates example %#",
  async (name, args, expected) => {
    const r = await run(name, args);
    expect(r.structuredContent).toMatchObject({
      result: expected,
      source_url: expect.stringContaining("utm_campaign=" + name),
    });
  },
);
const invalid: [string, Record<string, unknown>][] = [
  ["ohio_sales_tax", { county: "Delaware", amount: 100 }],
  ["ohio_sales_tax", { county: "Franklin", amount: 100, transit: "COTA" }],
  [
    "ohio_sales_tax_reverse",
    { county: "Franklin", total: 108, purchase_date: "2026-09-30" },
  ],
  ["ohio_sales_tax_reverse", { county: "Missing", total: 108 }],
  ["lease_vs_buy_car", { ...lease, annual_miles: 12000 }],
  ["boat_shipping_estimate", { ...boat, route: "not-listed" }],
  ["kentucky_paycheck", { gross_pay: 52000, pay_frequency: "monthly" }],
  [
    "maryland_paycheck",
    {
      county: "Carroll",
      gross_pay: 49000,
      pay_frequency: "monthly",
      tax_year: 2027,
    },
  ],
];
test.each(invalid)("%s declines unsafe assumptions %#", async (name, args) => {
  try {
    expect((await run(name, args)).isError).toBe(true);
  } catch (err) {
    expect(String(err)).toMatch(/invalid|parameter|argument/i);
  }
});
test("snapshots cover the announced data", () => {
  expect(Object.keys(ohio)).toHaveLength(93);
  expect(Object.keys(metros)).toHaveLength(52);
  expect(routes.length).toBeGreaterThanOrEqual(211);
  for (const row of routes) {
    expect(row.prices).toHaveLength(16);
    for (let i = 0; i < 16; i += 2)
      expect(row.prices[i + 1]).toBeGreaterThan(row.prices[i]);
  }
});
test("expired data cannot silently drive a current calculation", async () => {
  vi.setSystemTime(new Date("2099-01-01T06:00:00Z"));
  expect((await run("boat_shipping_estimate", boat)).isError).toBe(true);
  expect(
    (await run("ohio_sales_tax", { county: "Franklin", amount: 10 })).isError,
  ).toBe(true);
  const basic = await run("square_foot_price", {
    mode: "total_price",
    price_per_sq_ft: 100,
    area_sq_ft: 2000,
    city: "Houston",
  });
  expect(basic.structuredContent?.result).toEqual({
    area_sq_ft: 2000,
    price_per_sq_ft: 100,
    total_price: 200000,
  });
});

test("ZIP lookup selects a quarter and handles split areas and districts", async () => {
  vi.setSystemTime(new Date("2026-12-14T16:00:00Z"));
  expect(Object.keys(zipAreas).length).toBeGreaterThan(1200);
  const ask = (args: Record<string, unknown>) =>
    run("ohio_sales_tax", { amount: 100, ...args });
  expect((await ask({ zip: "43215" })).structuredContent?.result).toMatchObject(
    { county: "Franklin", tax: 8 },
  );
  expect((await ask({ zip: "43017" }))._meta?.code).toBe("ambiguous_zip");
  expect((await ask({ zip: "43017", county: "Wood" }))._meta?.code).toBe(
    "conflicting_input",
  );
  expect((await ask({ zip: "43017", county: "Delaware" }))._meta?.code).toBe(
    "ambiguous_location",
  );
  expect(
    (await ask({ zip: "43017", county: "Delaware", transit: "COTA" }))
      .structuredContent?.result,
  ).toMatchObject({ tax: 8 });
  expect((await ask({ zip: "99999" }))._meta?.code).toBe("unknown_zip");
  expect((await ask({}))._meta?.code).toBe("missing_location");
  const q1 = await run("ohio_sales_tax_reverse", {
    zip: "43215",
    purchase_date: "2027-03-31",
    total: 108,
  });
  expect(q1.structuredContent?.data_effective_date).toEqual("2027-01-01");
  expect(q1.structuredContent?.result).toMatchObject({
    tax: 8,
    pre_tax_amount: 100,
  });
  expect(periods[1].rates).toMatchObject({ Warren: 7.25 });
});
test("a new city pair resolves only in the published direction", async () => {
  vi.setSystemTime(new Date(fresh.checked + "T16:00:00Z"));
  const args = {
    profile: boat.profile,
    season: boat.season,
    from_city: "Annapolis, MD",
    to_city: "Boston, MA",
  };
  const trip = await run("boat_shipping_estimate", args);
  expect(trip.structuredContent?.result).toMatchObject({
    distance_miles: 427,
    estimate_low: routes.find((r) => r.route === "annapolis-md-to-boston-ma")!
      .prices[4],
  });
  expect(
    (
      await run("boat_shipping_estimate", {
        ...args,
        from_city: "Houston, TX",
        to_city: "Orlando, FL",
      })
    ).isError,
  ).toBe(true);
  expect(
    (await run("boat_shipping_estimate", { ...args, route: boat.route }))
      .isError,
  ).toBe(true);
});

test("directory examples support the extended calculator inputs", async () => {
  const checks: [string, Record<string, unknown>, Record<string, number>][] = [
    [
      "ohio_sales_tax",
      {
        amount: 50,
        quantity: 3,
        discount: 15,
        shipping: 5,
        county: "Franklin",
      },
      { taxable_amount: 140, tax: 11.2 },
    ],
    [
      "debt_yield",
      {
        loan_amount: 100000,
        net_operating_income: 10000,
        min_debt_yield_percent: 8,
        interest_rate_percent: 0,
        amortization_years: 20,
      },
      { max_loan_by_yield: 125000, annual_debt_service: 5000, dscr: 2 },
    ],
    [
      "debt_yield",
      {
        loan_amount: 100000,
        net_operating_income: 10000,
        interest_rate_percent: 6,
        amortization_years: 30,
      },
      { annual_debt_service: 7194.61 },
    ],
    [
      "blended_rate",
      {
        loans: [
          { balance: 1000, rate_percent: 8 },
          { balance: 2000, rate_percent: 5 },
        ],
        refinance_rate_percent: 4,
        refinance_term_years: 5,
      },
      { refinance_monthly_payment: 55.25, annual_interest_savings: 60 },
    ],
    [
      "square_foot_price",
      { total_price: 200000, area_sq_m: 92.90304 },
      { area_sq_ft: 1000, price_per_sq_ft: 200 },
    ],
    [
      "roof_square_footage",
      { length_ft: 38, width_ft: 28, overhang_ft: 1 },
      { footprint_sq_ft: 1200, bundle_estimate: 45 },
    ],
    [
      "lease_vs_buy_car",
      { ...lease, acquisition_fee: 300, disposition_fee: 200 },
      { lease_total_cost: 14900 },
    ],
    [
      "kentucky_paycheck",
      {
        gross_pay: 52000,
        pay_frequency: "weekly",
        occupational_tax_percent: 1,
        extra_federal_per_period: 10,
        extra_state_per_period: 5,
        post_tax_per_period: 2,
      },
      { net_per_period: 785.68 },
    ],
    [
      "maryland_paycheck",
      {
        gross_pay: 65000,
        pay_frequency: "biweekly",
        county: "Baltimore City",
        extra_federal_per_period: 10,
        extra_state_per_period: 0,
        post_tax_per_period: 1,
      },
      { net_per_period: 1895.26 },
    ],
  ];
  for (const [key, args, result] of checks)
    expect((await run(key, args)).structuredContent, key).toMatchObject({
      result,
    });
});
test("ambiguous and impossible extended inputs receive clarification", async () => {
  for (const [tool, args] of [
    ["ohio_sales_tax", { amount: 5, discount: 6, county: "Franklin" }],
    ["square_foot_price", { total_price: 5000, area_sq_m: 30, area_sq_ft: 30 }],
    [
      "debt_yield",
      {
        loan_amount: 100000,
        net_operating_income: 10000,
        amortization_years: 20,
      },
    ],
    ["boat_shipping_estimate", { ...boat, length_ft: 28, beam_ft: 10 }],
  ] as const)
    expect((await run(tool, args)).isError).toBe(true);
  const rev = await run("ohio_sales_tax_reverse", {
    total: 108,
    county: "Franklin",
  });
  expect(rev.structuredContent?.source_url).toContain("mode=reverse&");
});

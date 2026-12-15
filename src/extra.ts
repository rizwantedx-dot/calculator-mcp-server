import { z } from "zod";
import { Decimal as D } from "decimal.js";
import type { Calculators } from "./tools.js";
import ohio from "./data/ohio.json" with { type: "json" };
import {
  periods,
  routes,
  zipAreas,
  ohioRange,
  findCity,
  cityName,
  destinations,
  fresh,
} from "./coverage.js";
import {
  common,
  answer,
  annotations,
  error,
  money,
  today,
} from "./envelope.js";

const n = z.number(),
  dollars = z.number().min(0).max(1e10).multipleOf(0.01);
const name = z.string().trim().min(1).max(80);
const location = {
  county: name
    .optional()
    .describe("Ohio county. Required if the ZIP spans counties."),
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}$/)
    .optional()
    .describe(
      "Five-digit Ohio ZIP for a county estimate. Supply a ZIP or county.",
    ),
  transit: z
    .enum(["none", "COTA", "TARTA"])
    .optional()
    .describe(
      "For split counties, confirm the applicable transit district or none.",
    ),
  purchase_date: z.iso
    .date()
    .optional()
    .describe("Eastern calendar date, defaults to today"),
};
const splits: Record<string, string> = {
  Delaware: "Columbus, Dublin or Westerville",
  Fairfield: "Columbus or Reynoldsburg",
  Licking: "Reynoldsburg",
  Union: "Dublin",
  Wood: "Rossford",
};
// Offer close matches for a typo, but never apply a suggested rate silently.
function suggestCounty(input: string) {
  const word = input.toLowerCase().replace(/\s+county$/, "");
  const matches = Object.keys(ohio)
    .filter((name) => !/(COTA|TARTA)/.test(name))
    .map((name) => {
      const row = Array.from({ length: word.length + 1 }, (_, i) => i);
      for (const ch of name.toLowerCase()) {
        let diagonal = row[0]++;
        for (let j = 1; j <= word.length; j++) {
          const prior = row[j];
          row[j] = Math.min(
            prior + 1,
            row[j - 1] + 1,
            diagonal + Number(ch !== word[j - 1]),
          );
          diagonal = prior;
        }
      }
      return { name, d: row[word.length] };
    })
    .filter(({ d }) => d <= Math.min(2, Math.floor(word.length / 3)))
    .sort((a, b) => a.d - b.d);
  return matches.length
    ? "Which Ohio county did you mean? Possible matches include " +
        matches
          .slice(0, 3)
          .map((m) => m.name)
          .join(", ") +
        "."
    : "Which Ohio county applies? Please use a county name, not a city or ZIP.";
}
const cents = (x: D) => x.toDecimalPlaces(2).toNumber();
export function ohioTax(
  x: z.infer<z.ZodObject<typeof location>>,
  amount: number,
  reverse: boolean,
  shipping = 0,
  quantity = 1,
  discount = 0,
) {
  const date = x.purchase_date ?? today();
  const period = periods.find((p) => date >= p.from && date <= p.through);
  if (!period)
    return error(
      "Ohio coverage: " +
        ohioRange +
        ". Check the state finder for other dates.",
      "data_unavailable",
    );
  const rates: Record<string, number> = period.rates;
  const matches = x.zip ? zipAreas[x.zip] : undefined;
  if (x.zip && !matches)
    return error(
      "This ZIP is outside the Census coverage. Verify the Ohio county and retry with county alone.",
      "unknown_zip",
    );
  if (!x.county && !matches)
    return error(
      "What is the Ohio ZIP or county for this purchase? No street address needed.",
      "missing_location",
    );
  if (!x.county && matches && matches.length > 1)
    return error(
      "Which Ohio county applies? " +
        matches
          .map(
            (c) =>
              c +
              " (" +
              [rates[c], rates[c + " COTA"], rates[c + " TARTA"]]
                .filter(Boolean)
                .map((r) => r + "%")
                .join(" or ") +
              ")",
          )
          .join(", ") +
        ". Confirm the county before calculating.",
      "ambiguous_zip",
    );
  const submitted = x.county ?? matches![0];
  const county = Object.keys(ohio).find(
    (k) =>
      !/(COTA|TARTA)/.test(k) &&
      k.toLowerCase() === submitted.replace(/\s+county$/i, "").toLowerCase(),
  );
  if (!county) return error(suggestCounty(submitted), "unknown_county");
  if (matches && !matches.includes(county))
    return error(
      "The ZIP does not match this county. Census area includes " +
        matches.join(", ") +
        ". Confirm the county or correct the ZIP.",
      "conflicting_input",
    );
  const district = county === "Wood" ? "TARTA" : "COTA";

  const local = rates[county + " " + district];
  if (local && !x.transit)
    return error(
      "Is the purchase inside " +
        splits[county] +
        " in " +
        county +
        " County? Use " +
        district +
        " (" +
        local +
        "%) there or none (" +
        rates[county] +
        "%) elsewhere.",
      "ambiguous_location",
    );
  if (x.transit && x.transit !== "none" && (!local || x.transit !== district))
    return error(
      "Transit district does not match this county. Confirm the location.",
      "conflicting_input",
    );
  const rate = x.transit === district ? local : rates[county];
  const subtotal = new D(amount).mul(quantity);
  if (subtotal.lt(discount))
    return error(
      "The discount exceeds the purchase price. Check the quantity and discount.",
    );
  const base = reverse
    ? new D(amount).div(new D(rate).div(100).plus(1)).toDecimalPlaces(2)
    : subtotal.minus(discount).plus(shipping);
  const tax = reverse
    ? new D(amount).minus(base)
    : base.mul(rate).div(100).toDecimalPlaces(2);
  const result = {
    county,
    rate_percent: rate,
    state_rate_percent: 5.75,
    local_rate_percent: cents(new D(rate).minus(5.75)),
    ...(reverse
      ? { pre_tax_amount: cents(base) }
      : { taxable_amount: cents(base) }),
    tax: cents(tax),
    total: cents(base.plus(tax)),
  };
  return answer(
    reverse ? "ohio_sales_tax_reverse" : "ohio_sales_tax",
    "Ohio Sales Tax Calculator",
    "ohiosalestaxcalculator.com/",
    result,
    [
      ...(x.zip
        ? [
            "County estimated from a 2020 Census ZIP area. Verify the exact taxing jurisdiction with Ohio's Finder.",
          ]
        : []),
      county +
        " County, " +
        (x.transit ?? "standard district") +
        " on " +
        date +
        ". General taxable goods only.",
      reverse
        ? "Tax included in total."
        : quantity +
          " × $" +
          amount.toFixed(2) +
          " less $" +
          discount.toFixed(2) +
          ". Taxable shipping $" +
          shipping.toFixed(2) +
          " included.",
    ],
    {
      name: "Ohio Department of Taxation",
      url: period.url,
      date: period.from,
      updated: fresh.checked,
      other: [
        ...(period.basis !== period.url ? [period.basis] : []),
        ...(x.zip
          ? [
              "https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html",
              "https://thefinder.tax.ohio.gov/",
            ]
          : []),
      ],
    },
    reverse
      ? "Pre-tax $" + base.toFixed(2) + " plus $" + tax.toFixed(2) + " tax."
      : "Total $" +
          result.total.toFixed(2) +
          " including $" +
          tax.toFixed(2) +
          " tax.",
  );
}
const lease = z.strictObject({
  car_price: money.describe("Purchase price in USD before the down payment"),
  lease_monthly_payment: money,
  lease_down_payment: dollars,
  term_months: n
    .int()
    .min(1)
    .max(120)
    .describe("Lease length and comparison period in months"),
  buy_down_payment: dollars,
  loan_apr_percent: n.min(0).max(100),
  loan_term_months: n
    .int()
    .min(1)
    .max(120)
    .optional()
    .describe("Defaults to comparison term"),
  residual_value: dollars.describe(
    "Expected resale price in dollars at comparison end",
  ),
  annual_miles: n.int().min(0).max(200000).optional(),
  miles_limit: n
    .int()
    .min(0)
    .max(200000)
    .optional()
    .describe("Annual allowance"),
  excess_mile_fee: dollars
    .max(10)
    .optional()
    .describe("USD per excess mile, e.g. 0.25"),
  acquisition_fee: dollars
    .optional()
    .describe("One-time lease fee excluded from payments and down payment"),
  disposition_fee: dollars.optional().describe("Lease return fee"),
  lease_other_costs: dollars
    .optional()
    .describe("Additional lease costs excluding separately listed fees"),
  buy_other_costs: dollars.optional(),
});
export function compare(x: z.infer<typeof lease>) {
  if (x.buy_down_payment > x.car_price)
    return error("Buy down payment cannot exceed car price.");
  const mileage = [x.annual_miles, x.miles_limit, x.excess_mile_fee].filter(
    (v) => v !== undefined,
  );
  if (mileage.length > 0 && mileage.length < 3)
    return error(
      "What are your annual miles, the yearly lease allowance and the fee in dollars per excess mile?",
    );
  const m = x.term_months,
    term = x.loan_term_months ?? m,
    k = Math.min(m, term);
  const r = new D(x.loan_apr_percent).div(1200),
    p = new D(x.car_price).minus(x.buy_down_payment);
  const payment = r.isZero()
    ? p.div(term)
    : p.mul(r).div(new D(1).minus(r.plus(1).pow(-term)));
  const balance =
    k === term
      ? new D(0)
      : r.isZero()
        ? p.minus(payment.mul(k))
        : payment.mul(new D(1).minus(r.plus(1).pow(k - term))).div(r);
  const equity = new D(x.residual_value).minus(balance);
  const excess = new D(
    Math.max(0, (x.annual_miles ?? 0) - (x.miles_limit ?? 0)),
  )
    .mul(m)
    .div(12)
    .mul(x.excess_mile_fee ?? 0);
  const renting = new D(x.lease_monthly_payment)
    .mul(m)
    .plus(x.lease_down_payment)
    .plus(excess)
    .plus(x.acquisition_fee ?? 0)
    .plus(x.disposition_fee ?? 0)
    .plus(x.lease_other_costs ?? 0)
    .toDP(2);
  const buying = payment
    .mul(k)
    .plus(x.buy_down_payment)
    .plus(x.buy_other_costs ?? 0)
    .minus(equity)
    .toDP(2);
  const cheaper = buying.eq(renting)
    ? "tie"
    : buying.lt(renting)
      ? "buy"
      : "lease";
  const diff = buying.minus(renting).abs();
  return answer(
    "lease_vs_buy_car",
    "Lease vs Buy Car Calculator",
    "leasevsbuycarcalculator.com/",
    {
      lease_total_cost: cents(renting),
      buy_total_cost: cents(buying),
      difference: cents(diff),
      cheaper_option: cheaper,
      buy_equity_at_end: cents(equity),
      remaining_loan: cents(balance),
      monthly_loan_payment: cents(payment),
      mileage_charge: cents(excess),
    },
    [
      "Compare " +
        m +
        " months with a " +
        term +
        " month fixed loan and $" +
        x.residual_value +
        " resale value.",
      mileage.length
        ? "Excess mileage prorated."
        : "No excess mileage assumed.",
      "Down payments exclude monthly payments. Taxes, insurance, maintenance and fees only included if supplied.",
    ],
    undefined,
    cheaper === "tie"
      ? "Equal costs."
      : (cheaper === "buy" ? "Buying" : "Leasing") +
          " saves $" +
          diff.toFixed(2) +
          " over " +
          m +
          " months.",
  );
}
const profiles = [
  "18 ft bass boat, 7.5 ft beam",
  "24 ft center console, 8.5 ft beam",
  "30 ft sailboat, mast down, 10.5 ft beam",
  "40 ft cabin cruiser, 13.5 ft beam",
];
export function registerExtra(server: Calculators) {
  const details = {
    county: z.string(),
    rate_percent: n,
    state_rate_percent: n,
    local_rate_percent: n,
    tax: n,
    total: n,
  };
  server.registerTool(
    "ohio_sales_tax",
    {
      annotations,
      title: "Ohio Sales Tax",
      description:
        "Add Ohio sales tax to a pre-tax price. For a paid receipt including tax use ohio_sales_tax_reverse. Use ZIP or county. Confirm split jurisdictions. Coverage " +
        ohioRange +
        ". ",
      inputSchema: z.strictObject({
        ...location,
        amount: money.describe(
          "Unit price in USD before any supplied discount",
        ),
        quantity: n.int().min(1).max(10000).optional(),
        discount: dollars
          .optional()
          .describe("Total seller discount in USD before tax across all units"),
        shipping: dollars
          .optional()
          .describe("Taxable shipping in USD. Default zero."),
      }),
      outputSchema: {
        ...common,
        result: z.object({ ...details, taxable_amount: n }),
      },
    },
    (x) => ohioTax(x, x.amount, false, x.shipping, x.quantity, x.discount),
  );
  server.registerTool(
    "ohio_sales_tax_reverse",
    {
      annotations,
      title: "Ohio Tax Included",
      description:
        "Extract Ohio sales tax from a receipt total that already includes tax. Use ZIP or county. Coverage " +
        ohioRange +
        ".",
      inputSchema: z.strictObject({ ...location, total: money }),
      outputSchema: {
        ...common,
        result: z.object({ ...details, pre_tax_amount: n }),
      },
    },
    (x) => ohioTax(x, x.total, true),
  );
  server.registerTool(
    "lease_vs_buy_car",
    {
      annotations,
      title: "Lease vs Buy a Car",
      description:
        "Compare leasing versus buying a car over a common term including remaining auto loan, resale equity and excess miles.",
      inputSchema: lease,
      outputSchema: {
        ...common,
        result: z.object({
          lease_total_cost: n,
          buy_total_cost: n,
          difference: n,
          cheaper_option: z.string(),
          buy_equity_at_end: n,
          remaining_loan: n,
          monthly_loan_payment: n,
          mileage_charge: n,
        }),
      },
    },
    compare,
  );
  server.registerTool(
    "boat_shipping_estimate",
    {
      annotations,
      title: "Boat Shipping Route Estimates",
      description:
        "Estimate boat shipping by road, excluding sailing routes. Use only a matching route and boat profile. Ask for season. No custom quotes.",
      inputSchema: z.strictObject({
        route: name
          .optional()
          .describe(
            "Existing directed route slug such as miami-fl-to-tampa-fl. Alternatively supply from_city and to_city.",
          ),
        from_city: name
          .optional()
          .describe(
            "Pickup city and state. Supported cities: " +
              Object.keys(destinations).join("; "),
          ),
        to_city: name
          .optional()
          .describe(
            "Delivery city and state, such as Tampa, FL. Never substitute a nearby city.",
          ),
        profile: z.enum(profiles).optional(),
        length_ft: n
          .positive()
          .max(500)
          .optional()
          .describe("Exact supported vessel length. Give beam too."),
        beam_ft: n
          .positive()
          .max(200)
          .optional()
          .describe(
            "Exact supported vessel width. Confirm the matching vessel type.",
          ),
        season: z.enum(["apr_sep", "oct_mar"]),
      }),
      outputSchema: {
        ...common,
        result: z.object({
          distance_miles: n,
          distance_basis: z.string(),
          estimate_low: n,
          estimate_high: n,
          per_mile_low: n,
          per_mile_high: n,
        }),
      },
    },
    (x) => {
      if (today() > fresh.boatThrough)
        return error("Route estimates need a new review.", "data_unavailable");
      if (x.route && (x.from_city || x.to_city))
        return error(
          "Give either a route or a city pair.",
          "conflicting_input",
        );
      if (!x.route && (!x.from_city || !x.to_city))
        return error(
          "Which pickup and delivery cities should I use? Include each state.",
          "missing_location",
        );
      const from = findCity(x.from_city ?? ""),
        to = findCity(x.to_city ?? "");
      const row = routes.find(
        (r) => r.route === (x.route ?? from + "-to-" + to),
      );
      if (!row)
        return error(
          from
            ? "No published price for this trip. Available destinations from " +
                cityName(from) +
                ": " +
                destinations[cityName(from)].join("; ")
            : "This route is not listed. Check the cities and states or use the full boat calculator for a custom route.",
          "unknown_place",
        );
      const dims = [
        [18, 7.5],
        [24, 8.5],
        [30, 10.5],
        [40, 13.5],
      ];
      const index = dims.findIndex(
        ([length, beam]) => length === x.length_ft && beam === x.beam_ft,
      );
      if (
        (x.length_ft !== undefined || x.beam_ft !== undefined) &&
        (index < 0 || (x.profile && profiles[index] !== x.profile))
      )
        return error(
          "These dimensions do not match a published vessel profile. Enter custom dimensions at https://www.boatshippingcostcalculator.org/",
          "unsupported_profile",
        );
      if (!x.profile)
        return error(
          index < 0
            ? "Which published boat profile fits? " + profiles.join("; ")
            : "Please confirm the boat matches this profile: " +
                profiles[index],
          "missing_profile",
        );
      const trip = row.route.split("-to-").map(cityName).join(" → ");
      const i =
        profiles.indexOf(x.profile) * 4 + (x.season === "apr_sep" ? 2 : 0);
      const [lo, hi] = row.prices.slice(i, i + 2);
      const site =
        "www.boatshippingcostcalculator.org/shipping/from-" + row.route + "/";
      return answer(
        "boat_shipping_estimate",
        "Boat Shipping Cost Calculator",
        site,
        {
          distance_miles: row.miles,
          distance_basis: "Published road route estimate",
          estimate_low: lo,
          estimate_high: hi,
          per_mile_low: cents(new D(lo).div(row.miles)),
          per_mile_high: cents(new D(hi).div(row.miles)),
        },
        [
          x.profile +
            " on carrier trailer. " +
            trip +
            ", " +
            (x.season === "apr_sep" ? "Apr–Sep" : "Oct–Mar") +
            ".",
          "Published scenario only. Actual permits, escorts and pickup details can change pricing.",
        ],
        {
          name: "Boat Shipping Cost Calculator route table snapshot",
          url: "https://" + site,
          date: fresh.checked,
          updated: fresh.checked,
        },
        "Estimated freight $" + lo + "–$" + hi + ".",
      );
    },
  );
}

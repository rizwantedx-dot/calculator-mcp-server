import { ohioRange, fresh, metroLabel, routes } from "./coverage.js";
export const brand = "Calculator MCP";
export const version = "0.6.0";
export const production = process.env.NODE_ENV === "production";
export const host = process.env.HOST || (production ? "0.0.0.0" : "127.0.0.1");
export function publicOrigin() {
  const value =
    process.env.PUBLIC_ORIGIN ||
    (production
      ? "https://calculatormcp.store"
      : "http://127.0.0.1:" + (process.env.PORT || 8788));
  const url = new URL(value);
  if (
    url.origin !== value ||
    !(
      url.protocol === "https:" ||
      (!production &&
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname))
    )
  )
    throw Error(
      "Set PUBLIC_ORIGIN to the HTTPS origin without a trailing slash",
    );
  return url.origin;
}
const oh =
  "https://tax.ohio.gov/business/sales-and-use-tax/rate-tables/by-county-q4-2026";
const irs = "https://www.irs.gov/instructions/i1040c";
export const guides: Record<
  string,
  [string, string, string, string, ...string[]]
> = {
  ohio_sales_tax: [
    "Ohio sales tax",
    "Multiply the unit price by quantity, subtract any seller discount and add taxable shipping. Multiply by the county and transit rate, round to cents, then add the tax.",
    "For a $250 taxable purchase in Franklin County on November 1, 2026, 8% adds $20. The total is $270.",
    "Coverage: " +
      ohioRange +
      ". ZIP areas approximate county boundaries. Confirm the district for Delaware, Fairfield, Licking, Union and Wood counties.",
    oh,
    "https://tax.ohio.gov/business/sales-and-use-tax/sales-and-use-tax",
    "https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html",
    "https://ohiosalestaxcalculator.com/",
  ],
  ohio_sales_tax_reverse: [
    "Ohio tax included in a receipt",
    "Divide the receipt total by one plus the tax rate as a decimal. Subtract the rounded base from the receipt total.",
    "A $108 Franklin County receipt at 8% in November 2026 contains $8 tax and $100 before tax.",
    "Use only for a fully taxable purchase with one rate during " +
      ohioRange +
      ".",
    oh,
    "https://tax.ohio.gov/business/sales-and-use-tax/sales-and-use-tax",
    "https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html",
    "https://ohiosalestaxcalculator.com/",
  ],
  maryland_paycheck: [
    "Maryland take-home pay",
    "Annualize regular wages, apply federal and payroll taxes, then estimate Maryland and county deductions using the residence county and allowances. Divide net wages by pay periods.",
    "A single Baltimore City resident earning $65,000 in 2026 with zero allowances and no deductions has estimated biweekly take-home pay of $1,906.26.",
    "One job up to $200,000. This is a period average. Optional extra withholding and after-tax deductions reduce take-home pay. Credits and overtime premiums are excluded.",
    "https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf",
    irs,
    "https://help.nfc.usda.gov/bulletins/2026/1783003892.htm",
  ],
  kentucky_paycheck: [
    "Kentucky take-home pay",
    "Annualize gross wages and deduct federal, payroll and Kentucky taxes. The supplied local rate applies to gross wages.",
    "At $52,000 a year in 2026, a single worker with no deductions and an illustrative 1% local rate takes home about $802.68 a week.",
    "Confirm your combined occupational rate. Enter extra withholding and after-tax deductions per pay period. Local caps, credits and multiple jobs fall outside this estimate. Annual wages are limited to $200,000.",
    "https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf",
    irs,
  ],
  lease_vs_buy_car: [
    "Lease or buy a car",
    "Compare lease payments, fees and mileage with the purchase down payment plus loan payments and costs minus resale equity. Equity equals resale value less remaining principal.",
    "A $30,000 car financed for 60 months at 0% with no down payment has $12,000 outstanding after 36 months. A $19,000 resale leaves $7,000 equity.",
    "Use the same comparison period. Include taxes, insurance and extra fees in the supplied costs where relevant.",
    "https://leasevsbuycarcalculator.com/",
  ],
  boat_shipping_estimate: [
    "Boat shipping costs",
    "Match a published road route, vessel profile and season. Divide each end of the freight range by road miles for an average cost per mile.",
    "For a Miami to Tampa example, choose a 24 ft center console with an 8.5 ft beam and compare October–March against April–September.",
    "Snapshot checked " +
      fresh.checked +
      " covering " +
      routes.length +
      " directed routes and four profiles. Permits, escorts and access can change a quote.",
    "https://www.boatshippingcostcalculator.org/shipping/from-miami-fl-to-tampa-fl/",
  ],
  roof_square_footage: [
    "Roof area and shingle bundles",
    "Multiply footprint by the square root of one plus the squared rise-to-run ratio. Divide by 100 for roofing squares. Apply waste and round the final bundle count up.",
    "A 40 by 30 ft footprint at 6/12 pitch covers about 1,341.64 square feet. With 10% waste and three bundles per square, order 45 bundles.",
    "Include overhangs in the footprint or specify a uniform extension per side, once. This assumes one uniform pitch.",
    "https://www.roofsquarefootagecalculator.com/",
  ],
  square_foot_price: [
    "Price per square foot",
    "Divide total price by livable area, or multiply a known unit price by area to estimate a total.",
    "A $360,000 property with 1,800 square feet costs $200 per square foot.",
    "Use square feet or square meters. One square foot equals 0.09290304 square meters. Optional comparisons use " +
      metroLabel +
      " median metro listing prices. An individual appraisal also depends on condition and location.",
    "https://www.squarefootpricecalculator.com/",
  ],
  debt_yield: [
    "Debt yield",
    "Divide annual net operating income by loan principal and multiply by 100. Property value gives loan-to-value. For a target yield, divide annual income by the target as a decimal. Debt service coverage divides annual income by twelve monthly loan payments.",
    "$120,000 annual NOI divided by a $1,500,000 loan gives an 8% debt yield.",
    "Use annual operating income before debt service. Debt service assumes fixed monthly payments. Lenders may impose other limits.",
    "https://debtyieldcalculation.com/",
  ],
  blended_rate: [
    "Blended interest rate",
    "Multiply each balance by its annual rate, add these products, then divide by total outstanding balance.",
    "$200,000 at 5% plus $100,000 at 8% gives a blended rate of 6% and $18,000 simple annual interest.",
    "Use two to ten loans. Compare a proposed refinance rate on the same principal. The annual estimate assumes constant balances and excludes compounding and fees.",
    "https://blendedratecalculator.net/",
  ],
};
export const toolPath = (name: string) => "/tools/" + name.replaceAll("_", "-");

export const methodURL = (name: string) =>
  process.env.CALCULATOR_STDIO === "1" && !process.env.PUBLIC_ORIGIN
    ? "calculator://methods/" + name
    : publicOrigin() + toolPath(name);

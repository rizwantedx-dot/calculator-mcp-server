import type { examples } from "./examples.js";
export const intents: Record<keyof typeof examples, string> = {
  ohio_sales_tax:
    "Ohio subtotal before tax. Ask whether the amount already includes tax if unclear.",
  ohio_sales_tax_reverse:
    "Ohio receipt total with tax included. Recover the pretax price and tax portion.",
  maryland_paycheck:
    "Maryland net pay. Clarify Baltimore City versus Baltimore County before calculating.",
  kentucky_paycheck:
    "Kentucky net pay. Confirm the local occupational tax percentage.",
  west_virginia_paycheck:
    "West Virginia net pay. Confirm allowances and Charleston fee weeks.",
  new_jersey_paycheck:
    "New Jersey net pay for a single resident with one private employer.",
  claude_token_cost:
    "Claude API usage charges, including prompt caching. Exclude subscription fees.",
  debt_yield:
    "Commercial mortgage debt yield using annual NOI and loan principal, with optional LTV and DSCR.",
  blended_rate:
    "Weighted interest rate across loans with different balances and rates.",
  square_foot_price:
    "Property price per square foot or total value from area and unit price.",
  roof_square_footage:
    "Pitched roof area, roofing squares and shingle bundle counts.",
  lease_vs_buy_car:
    "Car lease versus purchase cost over the same ownership period.",
  boat_shipping_estimate:
    "Boat transport by road for supported city pairs. Excludes sailing routes.",
};

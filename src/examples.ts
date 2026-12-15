export const examples = {
  west_virginia_paycheck: {
    gross_pay: 60000,
    pay_frequency: "annual",
    tax_year: 2026,
    allowances: 1,
    charleston_weeks: 52,
  },
  new_jersey_paycheck: {
    gross_pay: 60000,
    pay_frequency: "annual",
    tax_year: 2026,
    personal_exemption: "self",
  },
  claude_token_cost: {
    model: "claude-sonnet-4-6",
    input_tokens: 10000,
    output_tokens: 2000,
  },
  ohio_sales_tax: {
    amount: 250,
    county: "Franklin",
    purchase_date: "2026-11-01",
  },
  ohio_sales_tax_reverse: {
    total: 108,
    county: "Franklin",
    purchase_date: "2026-11-01",
  },
  maryland_paycheck: {
    gross_pay: 65000,
    county: "Baltimore City",
    pay_frequency: "biweekly",
    tax_year: 2026,
  },
  kentucky_paycheck: {
    gross_pay: 52000,
    pay_frequency: "weekly",
    occupational_tax_percent: 1,
    tax_year: 2026,
  },
  lease_vs_buy_car: {
    car_price: 30000,
    lease_monthly_payment: 375,
    lease_down_payment: 2000,
    buy_down_payment: 3000,
    term_months: 36,
    loan_apr_percent: 5,
    loan_term_months: 60,
    residual_value: 19000,
  },
  boat_shipping_estimate: {
    from_city: "Miami, FL",
    to_city: "Tampa, FL",
    profile: "24 ft center console, 8.5 ft beam",
    season: "oct_mar",
  },
  roof_square_footage: {
    length_ft: 40,
    width_ft: 30,
    pitch: "6/12",
    waste_percent: 10,
    bundles_per_square: 3,
  },
  square_foot_price: {
    mode: "price_per_sq_ft",
    total_price: 360000,
    area_sq_ft: 1800,
    city: "Houston, TX",
  },
  debt_yield: {
    loan_amount: 1500000,
    net_operating_income: 120000,
    property_value: 2000000,
  },
  blended_rate: {
    loans: [
      { balance: 200000, rate_percent: 5 },
      { balance: 100000, rate_percent: 8 },
    ],
  },
};

import { Decimal as D } from "decimal.js";

const round = (x: D, places = 2) =>
  x.toDecimalPlaces(places, D.ROUND_HALF_UP).toNumber();

export function debt(
  noi: number,
  loan: number,
  value?: number,
  target?: number,
  apr?: number,
  years?: number,
) {
  return {
    ...(target
      ? { max_loan_by_yield: round(new D(noi).mul(100).div(target)) }
      : {}),
    ...(apr !== undefined && years ? service(noi, loan, apr, years) : {}),
    debt_yield_percent: round(new D(noi).times(100).div(loan), 6),
    ...(value
      ? { ltv_percent: round(new D(loan).times(100).div(value), 6) }
      : {}),
  };
}

export function blended(
  loans: { balance: number; rate_percent: number }[],
  refi?: number,
  term?: number,
) {
  const total = loans.reduce((s, l) => s.plus(l.balance), new D(0));
  const weighted = loans.reduce(
    (s, l) => s.plus(new D(l.balance).times(l.rate_percent)),
    new D(0),
  );
  return {
    ...(refi !== undefined && term
      ? { refinance_monthly_payment: round(payment(total, refi, term)) }
      : {}),
    ...(refi === undefined
      ? {}
      : {
          refinance_annual_interest: round(total.mul(refi).div(100)),
          annual_interest_savings: round(
            weighted.minus(total.mul(refi)).div(100),
          ),
        }),
    total_balance: round(total),
    blended_rate_percent: round(weighted.div(total), 6),
    annual_interest: round(weighted.div(100)),
  };
}

export function price(area: number, input: number, reverse: boolean) {
  const x = new D(input);
  return {
    area_sq_ft: area,
    total_price: round(reverse ? x.times(area) : x),
    price_per_sq_ft: round(reverse ? x : x.div(area)),
  };
}

export function roof(
  length: number,
  width: number,
  rise: number,
  waste: number,
  bundles: number,
  overhang = 0,
) {
  const footprint = new D(length)
    .plus(new D(overhang).mul(2))
    .times(new D(width).plus(new D(overhang).mul(2)));
  const factor = new D(rise).div(12).pow(2).plus(1).sqrt();
  const area = footprint.times(factor);
  const squares = area.div(100);
  const adjusted = squares.times(new D(waste).plus(100)).div(100);
  return {
    footprint_sq_ft: round(footprint),
    pitch_factor: round(factor, 6),
    roof_area_sq_ft: round(area),
    roofing_squares: round(squares, 4),
    squares_with_waste: round(adjusted, 4),
    bundle_estimate: adjusted.times(bundles).ceil().toNumber(),
  };
}

function payment(loan: D, apr: number, years: number) {
  const rate = new D(apr).div(1200);
  return rate.isZero()
    ? loan.div(years * 12)
    : loan.mul(rate).div(new D(1).minus(rate.plus(1).pow(-12 * years)));
}
function service(noi: number, loan: number, apr: number, years: number) {
  const annual = payment(new D(loan), apr, years).mul(12);
  return {
    annual_debt_service: round(annual),
    dscr: round(new D(noi).div(annual), 4),
  };
}
export const fromMeters = (area: number) =>
  new D(area).div("0.09290304").toNumber();
export const metric = (area: number, total: number) => ({
  area_sq_m: round(new D(area).mul("0.09290304"), 6),
  price_per_sq_m: round(new D(total).div(area).div("0.09290304")),
});

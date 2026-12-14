import { Decimal as D } from "decimal.js";

const round = (x: D, places = 2) =>
  x.toDecimalPlaces(places, D.ROUND_HALF_UP).toNumber();

export function debt(noi: number, loan: number, value?: number) {
  return {
    debt_yield_percent: round(new D(noi).times(100).div(loan), 6),
    ...(value
      ? { ltv_percent: round(new D(loan).times(100).div(value), 6) }
      : {}),
  };
}

export function blended(loans: { balance: number; rate_percent: number }[]) {
  const total = loans.reduce((s, l) => s.plus(l.balance), new D(0));
  const weighted = loans.reduce(
    (s, l) => s.plus(new D(l.balance).times(l.rate_percent)),
    new D(0),
  );
  return {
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
) {
  const footprint = new D(length).times(width);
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

import Decimal from 'decimal.js';

export const FX_RATE = new Decimal(4100);

export function roundUSD(value: Decimal.Value): Decimal {
  return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function roundKHR(value: Decimal.Value): Decimal {
  return new Decimal(value)
    .div(100)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
    .mul(100);
}

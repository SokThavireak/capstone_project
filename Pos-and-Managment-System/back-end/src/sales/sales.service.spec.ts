import Decimal from 'decimal.js';
import { FX_RATE, roundKHR, roundUSD } from '../common/currency-policy';

describe('POS Pricing & Return Math', () => {
  it('applies USD ROUND_UP boundaries for nonnegative monetary values while preserving 4100 FX and KHR nearest-100 rounding', () => {
    expect(FX_RATE.toNumber()).toBe(4100);
    expect(roundUSD('0.000').toFixed(2)).toBe('0.00');
    expect(roundUSD('0.001').toFixed(2)).toBe('0.01');
    expect(roundUSD('0.009').toFixed(2)).toBe('0.01');
    expect(roundUSD('1.120').toFixed(2)).toBe('1.12');
    expect(roundUSD('1.121').toFixed(2)).toBe('1.13');
    expect(roundUSD('10.991').toFixed(2)).toBe('11.00');
    expect(roundKHR(276749).toNumber()).toBe(276700);
    expect(roundKHR(276750).toNumber()).toBe(276800);
  });
  it('allocates fixed line discount once across the line and refunds $8 per unit on two separate 1-unit returns', () => {
    const price = new Decimal(10);
    const qty = new Decimal(2);
    const lineGross = price.times(qty); // 20
    const lineDisc = Decimal.min(new Decimal(4), lineGross); // 4
    const netLineTotal = lineGross.minus(lineDisc); // 16

    // Return 1st unit
    const r1 = netLineTotal.times(1).div(qty).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    expect(r1.toNumber()).toBe(8);

    // Return 2nd (final) unit
    const r2 = netLineTotal.minus(r1);
    expect(r2.toNumber()).toBe(8);
    expect(r1.plus(r2).toNumber()).toBe(16);
  });

  it('assigns rounding remainder to the final return so cumulative refund equals original payment', () => {
    const netLineTotal = new Decimal('10.00'); // e.g. 3 units for $10 after order discount
    const qty = new Decimal(3);

    const r1 = netLineTotal.times(1).div(qty).toDecimalPlaces(2, Decimal.ROUND_HALF_UP); // 3.33
    const r2 = netLineTotal.times(1).div(qty).toDecimalPlaces(2, Decimal.ROUND_HALF_UP); // 3.33
    const r3 = netLineTotal.minus(r1.plus(r2)); // 3.34

    expect(r1.toNumber()).toBe(3.33);
    expect(r2.toNumber()).toBe(3.33);
    expect(r3.toNumber()).toBe(3.34);
    expect(r1.plus(r2).plus(r3).toNumber()).toBe(10.0);
  });

  it('calculates 1.5m @ $45/m @ 4100 KHR/USD ($67.50 / 276,800 KHR rounded to nearest 100, $70 cash -> $2.50 change) and 0.5m partial return ($22.50)', () => {
    const price = new Decimal(45);
    const qty = new Decimal(1.5);
    const rate = new Decimal(4100);
    const total = price.times(qty).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const rawKHR = total.times(rate);
    const totalKHR = rawKHR.div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100);
    const adjustment = totalKHR.minus(rawKHR);
    const tendered = new Decimal(70);
    const change = tendered.minus(total).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    expect(total.toNumber()).toBe(67.5);
    expect(rawKHR.toNumber()).toBe(276750);
    expect(totalKHR.toNumber()).toBe(276800);
    expect(adjustment.toNumber()).toBe(50);
    expect(change.toNumber()).toBe(2.5);

    // Boundary check: 276,749 -> 276,700 vs 276,750 -> 276,800
    expect(new Decimal(276749).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber()).toBe(276700);
    expect(new Decimal(276750).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber()).toBe(276800);

    const returnQty = new Decimal(0.5);
    const refund = total.times(returnQty).div(qty).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const netSales = total.minus(refund);
    expect(refund.toNumber()).toBe(22.5);
    expect(netSales.toNumber()).toBe(45.0);
  });
});

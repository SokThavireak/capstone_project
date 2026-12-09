import { ValidateBy } from 'class-validator';
import Decimal from 'decimal.js';

export function HasDecimalPlaces(maximum: number) {
  return ValidateBy({
    name: 'hasDecimalPlaces',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'number' && Number.isFinite(value) && new Decimal(value).decimalPlaces() <= maximum,
      defaultMessage: (args) => `${args?.property ?? 'value'} must have at most ${maximum} decimal places`,
    },
  });
}

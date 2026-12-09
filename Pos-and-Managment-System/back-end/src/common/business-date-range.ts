import { BadRequestException } from '@nestjs/common';
import { isISO8601 } from 'class-validator';

export function businessDateRange(from?: string, to?: string) {
  const parse = (value: string | undefined, label: string) => {
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string' || !isISO8601(value, { strict: true, strictSeparator: true })) {
      throw new BadRequestException(`${label} must be a valid ISO date or timestamp`);
    }
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const timestamp = dateOnly
      ? `${value}T00:00:00+07:00`
      : /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}+07:00`;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${label} must be a valid ISO date or timestamp`);
    }
    if (dateOnly && label === 'to') date.setUTCDate(date.getUTCDate() + 1);
    return { date, dateOnly };
  };

  const start = parse(from, 'from');
  const end = parse(to, 'to');
  if (start && end && (start.date > end.date || (end.dateOnly && start.date.getTime() === end.date.getTime()))) {
    throw new BadRequestException('from must be before the end of the report period');
  }
  return { start: start?.date, end: end?.date, endOperator: end?.dateOnly ? '<' : '<=' };
}

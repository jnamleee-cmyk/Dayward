import { z } from 'zod';

import { formatDate } from './dates';
import { parseCents } from './money';

const amount = (min: number) =>
  z
    .string()
    .refine((value) => (parseCents(value) ?? -1) >= min, 'Enter an amount like 12.50')
    .transform((value) => parseCents(value) ?? 0);

export const positiveAmount = amount(1);
export const amountOrZero = amount(0);

export const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

export const wholeNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole number')
    .transform(Number)
    .refine((value) => value >= min && value <= max, `Enter a number from ${min} to ${max}`);

export type DateLimits = { min?: string; max: string };

export const dateWithin = ({ min, max }: DateLimits) =>
  z
    .string()
    .refine((value) => value <= max, `Choose ${formatDate(max)} or earlier`)
    .refine((value) => !min || value >= min, `Choose ${formatDate(min ?? max)} or later`);

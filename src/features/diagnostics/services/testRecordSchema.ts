import { z } from 'zod';

import type { TestRecord } from '@/database/schema';
import { isLocalDate, toLocalDate } from '@/shared/utils/dates';
import { centsToInput, parseCents } from '@/shared/utils/money';

export const testRecordSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title'),
    amount: z.string().refine((value) => parseCents(value) !== null, 'Enter an amount like 12.50'),
    date: z.string().trim().refine(isLocalDate, 'Enter a date as YYYY-MM-DD'),
    note: z.string().trim(),
  })
  .transform(({ amount, note, ...rest }) => ({
    ...rest,
    amountCents: parseCents(amount) ?? 0,
    note: note || null,
  }));

export type TestRecordFormValues = z.input<typeof testRecordSchema>;

export function toFormValues(record?: TestRecord): TestRecordFormValues {
  return {
    title: record?.title ?? '',
    amount: record ? centsToInput(record.amountCents) : '',
    date: record?.date ?? toLocalDate(new Date()),
    note: record?.note ?? '',
  };
}

// Parses the text directly to avoid floating point rounding.
export function parseCents(input: string): number | null {
  const match = /^(-?)\$?(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d{0,2}))?$/.exec(input.trim());
  if (!match) return null;
  const [, sign, dollars, cents] = match;
  if (!dollars && !cents) return null;
  const total =
    Number((dollars ?? '0').replaceAll(',', '')) * 100 + Number((cents ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(total)) return null;
  return sign && total !== 0 ? -total : total;
}

export function centsToInput(cents: number): string {
  const absolute = Math.abs(cents);
  const text = `${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
  return cents < 0 ? `-${text}` : text;
}

export function formatCents(cents: number): string {
  const text = centsToInput(Math.abs(cents)).replace(/\B(?=(\d{3})+(?=\.))/g, ',');
  return cents < 0 ? `-$${text}` : `$${text}`;
}

export function sumCents(items: { amountCents: number }[]): number {
  return items.reduce((sum, item) => sum + item.amountCents, 0);
}

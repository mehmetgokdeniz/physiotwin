import type { CurrencyCode } from '@physiotwin/shared';

const DEFAULT_FX_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  TRY: 35,
  EUR: 0.92
};

export function formatCentsDisplay(centsStr: string | undefined, currency: CurrencyCode): string {
  if (centsStr === undefined || !/^\d+$/.test(centsStr)) {
    return '—';
  }
  const usdCents = Number(centsStr);
  const convertedMinor = Math.round(usdCents * DEFAULT_FX_RATES[currency]);
  const major = (convertedMinor / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${currency} ${major}`;
}

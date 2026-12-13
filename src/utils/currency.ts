const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrPlainNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

export function parseRupeesInput(input: string | number): number {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? rupeesToPaise(input) : 0;
  }
  const cleaned = input.replace(/[₹,\s]/g, '');
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return rupeesToPaise(parsed);
}

export function formatINR(
  paise: number,
  options: { showDecimals?: boolean } = {}
): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safePaise / 100;
  if (options.showDecimals === false || (options.showDecimals === undefined && safePaise % 100 === 0)) {
    return inrWholeFormatter.format(rupees);
  }
  return inrFormatter.format(rupees);
}

export function formatINRNumber(paise: number): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  return inrPlainNumberFormatter.format(safePaise / 100);
}

/**
 * Formats large INR amounts using Indian Lakhs (L) and Crores (Cr) convention.
 * Ideal for chart axes and high-level compact summaries.
 */
export function formatINRCompact(paise: number): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const sign = safePaise < 0 ? '-' : '';
  const absRupees = Math.abs(safePaise) / 100;

  if (absRupees >= 1_00_00_000) {
    const cr = absRupees / 1_00_00_000;
    const formatted = cr.toFixed(cr >= 10 ? 1 : 2).replace(/\.?0+$/, '');
    return `${sign}₹${formatted} Cr`;
  }
  if (absRupees >= 1_00_000) {
    const lakh = absRupees / 1_00_000;
    const formatted = lakh.toFixed(lakh >= 10 ? 1 : 2).replace(/\.?0+$/, '');
    return `${sign}₹${formatted} L`;
  }
  if (absRupees >= 1_000) {
    const k = absRupees / 1_000;
    return `${sign}₹${k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${sign}${inrWholeFormatter.format(absRupees)}`;
}

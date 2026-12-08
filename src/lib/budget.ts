export interface Budget {
  amount: number;
  kind: "max" | "around" | "exact";
  currency: "₹" | "$" | null;
}

const MULT: Record<string, number> = {
  k: 1e3, thousand: 1e3, hazaar: 1e3,
  lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5,
  crore: 1e7, crores: 1e7,
  million: 1e6,
};
const UNIT = "(k|thousand|hazaar|lakhs?|lacs?|crores?|million)";
const NUM = "(\\d[\\d,]*(?:\\.\\d+)?)";
const RANGE = new RegExp(`${NUM}\\s*${UNIT}?\\s*(?:-|–|to)\\s*${NUM}\\s*${UNIT}?`, "i");
const SINGLE = new RegExp(`${NUM}\\s*${UNIT}?`, "i");
const MAX_RE = /\b(under|below|within|up to|upto|max(?:imum)?|not more than|no more than|at most|less than|capped at)\b/i;
const AROUND_RE = /\b(around|about|approx(?:imately)?|roughly|nearly)\b/i;

const toNum = (s: string, unit?: string) =>
  Number(s.replace(/,/g, "")) * (unit ? MULT[unit.toLowerCase()] : 1);

function currencyOf(q: string): "₹" | "$" | null {
  if (/\$|\busd\b|dollars?/i.test(q)) return "$";
  if (/₹|\brs\b|\binr\b|rupees?/i.test(q)) return "₹";
  return null;
}

export function parseBudget(quote: string | null): Budget | null {
  if (!quote) return null;
  const currency = currencyOf(quote);

  // A range like "10-15k" uses the upper end as the ceiling
  const r = quote.match(RANGE);
  if (r) {
    const hi = toNum(r[3], r[4] ?? r[2]);
    if (isFinite(hi) && hi > 0) return { amount: hi, kind: "max", currency };
  }

  const s = quote.match(SINGLE);
  if (!s) return null;
  const amount = toNum(s[1], s[2]);
  if (!isFinite(amount) || amount <= 0) return null;

  const kind = MAX_RE.test(quote) ? "max" : AROUND_RE.test(quote) ? "around" : "exact";
  return { amount, kind, currency };
}
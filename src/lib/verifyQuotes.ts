import { BriefItem } from "./types";

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

// Any confirmed/unclear item whose quote isn't in the original becomes "missing"
export function verifyQuotes(items: BriefItem[], original: string): BriefItem[] {
  const o = norm(original);
  return items.map((i) => {
    if (i.status === "missing") return { ...i, quote: null };
    if (!i.quote || !o.includes(norm(i.quote)))
      return { ...i, status: "missing", quote: null };
    return i;
  });
}
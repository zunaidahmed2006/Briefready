import { BriefItem, Question, ReviewResult } from "./types";
import { verifyQuotes } from "./verifyQuotes";

interface Rule {
  dimension: string;
  confirmed?: RegExp;
  unclear?: RegExp;
  confirmedAction: string;
  unclearAction: string;
  missingAction: string;
  ask: string;
}

const RULES: Rule[] = [
  {
    dimension: "Core deliverable",
    confirmed: /(build|make|create|design|develop)[^.,\n]{0,40}(website|site|app|logo|landing page|store)/i,
    confirmedAction: "Add to deliverables checklist",
    unclearAction: "",
    missingAction: "Ask what exactly should be built",
    ask: "What exactly do you want built (website, app, design, other)?",
  },
  {
    dimension: "Deadline",
    confirmed: /\b(by|before|on)\s+(\d{1,2}(st|nd|rd|th)?\s+[a-z]+|[a-z]+\s+\d{1,2})\b/i,
    unclear: /\b(quickly|asap|soon|urgent|fast|short time)\b/i,
    confirmedAction: "Add date to calendar",
    unclearAction: "To be confirmed: request an exact launch date",
    missingAction: "To be confirmed: ask for a deadline",
    ask: "What is the exact date you need this delivered?",
  },
  {
    dimension: "Visual direction",
    unclear: /\b(modern|clean|minimal|professional|attractive|sleek|nice|beautiful)\b/i,
    confirmedAction: "",
    unclearAction: "To be confirmed: ask for 2-3 reference sites",
    missingAction: "To be confirmed: ask about style preferences",
    ask: "Can you share 2-3 websites whose look you like?",
  },
  {
    dimension: "Page count and features",
    confirmed: /\b\d+\s*(pages?|screens?|features?)\b/i,
    confirmedAction: "Add to deliverables checklist",
    unclearAction: "",
    missingAction: "To be confirmed: clarify pages and functionality",
    ask: "How many pages do you need, and which features matter most?",
  },
  {
    dimension: "Content and assets",
    confirmed: /\b(i|we)('ll| will)\s+(provide|send|write|supply)[^.\n]{0,40}/i,
    confirmedAction: "Note client supplies content",
    unclearAction: "",
    missingAction: "To be confirmed: who supplies copy and media",
    ask: "Who will provide the text, images and logo?",
  },
  {
    dimension: "Budget",
    confirmed: /(\$|₹|rs\.?|inr|usd)\s?\d[\d,]*/i,
    confirmedAction: "Use as pricing input",
    unclearAction: "",
    missingAction: "To be confirmed: ask for a budget range",
    ask: "Do you have a budget range in mind?",
  },
];

export async function mockReview(text: string): Promise<ReviewResult> {
  await new Promise((r) => setTimeout(r, 400)); // fake loading

  const items: BriefItem[] = RULES.map((r) => {
    const c = r.confirmed && text.match(r.confirmed);
    if (c) return { dimension: r.dimension, status: "confirmed", quote: c[0], action: r.confirmedAction };
    const u = r.unclear && text.match(r.unclear);
    if (u) return { dimension: r.dimension, status: "unclear", quote: u[0], action: r.unclearAction };
    return { dimension: r.dimension, status: "missing", quote: null, action: r.missingAction };
  });

  const verified = verifyQuotes(items, text);

  const questions: Question[] = RULES.filter((_, i) => verified[i].status !== "confirmed").map((r, n) => ({
    text: r.ask,
    priority: n + 1,
  }));

  return { items: verified, questions };
}
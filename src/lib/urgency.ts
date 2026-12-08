const URGENT_WORDS = [
  // English
  "asap", "urgent", "immediately", "right away", "today", "tonight", "tomorrow", "this week", "end of day",
  // Hindi / Hinglish
  "jaldi", "jldi", "turant", "abhi chahiye", "kal tak", "aaj tak", "aaj hi",
  // Bengali (romanised)
  "taratari", "kal er moddhe",
  // Native script
  "जल्दी", "तुरंत", "जरूरी", "তাড়াতাড়ি", "জরুরি",
];

// A deadline this many days away (or fewer) counts as urgent
export const URGENT_DAYS = 7;

export function detectUrgency(text: string): string[] {
  const t = text.toLowerCase();
  return URGENT_WORDS.filter((w) =>
    /^[a-z\s]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w)
  );
}

export interface DeadlineInfo {
  phrase: string;   // exact words from the client
  date: string;     // YYYY-MM-DD, used for the calendar task
  daysLeft: number; // negative = already passed
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY_MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE}\\b`, "i");
const MONTH_DAY = new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "i");
const RELATIVE = /\b(?:within|withing|in)\s+(\d+)\s+(hour|day|week|month)s?\b/i;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
// Needs a lead word, so "call me on Monday" is not treated as a deadline
const WEEKDAY_RE = new RegExp(`\\b(?:by|before|until|till|due|next|this|coming)\\s+(?:the\\s+)?(${WEEKDAYS.join("|")})\\b`, "i");

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function make(phrase: string, date: Date, today: Date): DeadlineInfo {
  return { phrase, date: iso(date), daysLeft: Math.round((date.getTime() - today.getTime()) / 86400000) };
}

// A date long past is assumed to mean next year; a recent one counts as overdue
function monthDay(monthName: string, day: number, today: Date): Date {
  const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
  let date = new Date(today.getFullYear(), month, day);
  if ((date.getTime() - today.getTime()) / 86400000 < -30) date = new Date(today.getFullYear() + 1, month, day);
  return date;
}

export function detectDeadline(text: string, now: Date = new Date()): DeadlineInfo | null {
  const today = startOfDay(now);
  let m: RegExpMatchArray | null;

  if ((m = text.match(DAY_MONTH))) return make(m[0], monthDay(m[2], Number(m[1]), today), today);
  if ((m = text.match(MONTH_DAY))) return make(m[0], monthDay(m[1], Number(m[2]), today), today);

  if ((m = text.match(RELATIVE))) {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const date =
      unit === "month"
        ? new Date(today.getFullYear(), today.getMonth() + n, today.getDate())
        : addDays(today, unit === "hour" ? 0 : unit === "day" ? n : n * 7);
    return make(m[0], date, today);
  }

  if ((m = text.match(WEEKDAY_RE))) {
    const target = WEEKDAYS.indexOf(m[1].toLowerCase());
    let diff = (target - today.getDay() + 7) % 7;
    if (diff === 0 && /^next/i.test(m[0])) diff = 7;
    return make(m[0], addDays(today, diff), today);
  }

  if ((m = text.match(/\b(today|tonight|aaj tak|aaj hi)\b/i))) return make(m[0], today, today);
  if ((m = text.match(/\b(tomorrow|kal tak|kal er moddhe)\b/i))) return make(m[0], addDays(today, 1), today);

  return null;
}
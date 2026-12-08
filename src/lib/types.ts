export type Status = "confirmed" | "unclear" | "missing";

export interface BriefItem {
  dimension: string;
  status: Status;
  quote: string | null;
  action: string;
}

export interface Question {
  text: string;
  priority: number;
}

export interface Urgency {
  urgent: boolean;
  quote: string | null;
}

export interface ReviewResult {
  items: BriefItem[];
  questions: Question[];
  urgency?: Urgency; // optional, so old saved briefs and the mock still work
}
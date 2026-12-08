import { URGENT_DAYS, type DeadlineInfo } from "@/lib/urgency";
import { detectUrgency, detectDeadline, type DeadlineInfo } from "@/lib/urgency";
interface Props {
  matches: string[];
  deadline: DeadlineInfo | null;
  aiQuote?: string | null;
}

function describe(d: DeadlineInfo) {
  if (d.daysLeft < 0) return `already passed (${Math.abs(d.daysLeft)} day${Math.abs(d.daysLeft) > 1 ? "s" : ""} ago)`;
  if (d.daysLeft === 0) return "due today";
  if (d.daysLeft === 1) return "due tomorrow";
  return `due in ${d.daysLeft} days`;
}

export default function UrgencyBanner({ matches, deadline, aiQuote }: Props) {
  const close = deadline !== null && deadline.daysLeft <= URGENT_DAYS;
  // Skip the AI line if the word list already caught the same words
  const showAi = !!aiQuote && !matches.some((w) => aiQuote.toLowerCase().includes(w));

  if (matches.length === 0 && !close && !aiQuote) return null;

  const critical = close && deadline!.daysLeft <= 1;

  return (
    <div
      role="alert"
      className={`rounded-xl border p-4 text-sm text-red-800 ${
        critical ? "border-red-400 bg-red-100" : "border-red-300 bg-red-50"
      }`}
    >
      <strong>High priority request. Review this lead first.</strong>
      {close && (
        <p className="mt-1">
          Deadline "{deadline!.phrase}" is {describe(deadline!)}.
        </p>
      )}
      {matches.length > 0 && <p className="mt-1">Urgent wording found: {matches.join(", ")}.</p>}
      {showAi && <p className="mt-1">Time pressure spotted by AI: "{aiQuote}".</p>}
    </div>
  );
}
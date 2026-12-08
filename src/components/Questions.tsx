import { Question } from "@/lib/types";

interface Props {
  questions: Question[];
  onChange: (q: Question[]) => void;
}

export default function Questions({ questions, onChange }: Props) {
  return (
    <div className="space-y-2">
      {questions.map((q, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-5 text-xs text-gray-500">{i + 1}.</span>
          <input
            value={q.text}
            onChange={(e) => onChange(questions.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
            className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-900"
          />
          <button
            onClick={() => onChange(questions.filter((_, j) => j !== i))}
            className="text-xs text-red-600"
            aria-label="Remove question"
          >
            Remove
          </button>
        </div>
      ))}
      {questions.length === 0 && <p className="text-sm text-gray-500">No open questions.</p>}
    </div>
  );
}
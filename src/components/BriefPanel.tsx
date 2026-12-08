"use client";
import { useState } from "react";
import { ReviewResult, Status } from "@/lib/types";
import ItemCard from "./ItemCard";
import Questions from "./Questions";

const GROUPS: { status: Status; title: string }[] = [
  { status: "confirmed", title: "Confirmed" },
  { status: "unclear", title: "Unclear" },
  { status: "missing", title: "Missing" },
];

function buildText(r: ReviewResult) {
  const c = r.items.filter((i) => i.status === "confirmed");
  const t = r.items.filter((i) => i.status !== "confirmed");
  return [
    "PROJECT BRIEF",
    "",
    "Confirmed:",
    ...c.map((i) => `- ${i.dimension}: "${i.quote}"`),
    "",
    "To be confirmed:",
    ...t.map((i) => `- ${i.dimension} (${i.status}): ${i.action}`),
    "",
    "Questions for the client:",
    ...r.questions.map((q, n) => `${n + 1}. ${q.text}`),
  ].join("\n");
}

export default function BriefPanel({ result, onChange }: { result: ReviewResult; onChange: (r: ReviewResult) => void }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(label: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  }

  const confirmed = result.items.filter((i) => i.status === "confirmed");
  const questionsText = result.questions.map((q, n) => `${n + 1}. ${q.text}`).join("\n");

  return (
    <div className="space-y-5 rounded-xl border border-gray-300 bg-white p-4 text-gray-900">
      {GROUPS.map((g) => (
        <section key={g.status}>
          <h3 className="mb-2 text-sm font-medium">{g.title}</h3>
          <div className="space-y-2">
            {result.items.map(
              (item, idx) =>
                item.status === g.status && (
                  <ItemCard
                    key={idx}
                    item={item}
                    onChange={(n) => onChange({ ...result, items: result.items.map((x, j) => (j === idx ? n : x)) })}
                  />
                )
            )}
          </div>
        </section>
      ))}

      <section>
        <h3 className="mb-2 text-sm font-medium">Deliverables checklist</h3>
        {confirmed.length === 0 && <p className="text-sm text-gray-500">Nothing confirmed yet.</p>}
        {confirmed.map((i, n) => (
          <label key={n} className="flex items-center gap-2 text-sm">
            <input type="checkbox" /> {i.dimension}: {i.quote}
          </label>
        ))}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium">Questions to ask the client</h3>
        <Questions questions={result.questions} onChange={(q) => onChange({ ...result, questions: q })} />
      </section>

      <div className="flex gap-2">
        <button onClick={() => copy("brief", buildText(result))} className="rounded-lg bg-black px-3 py-2 text-sm text-white">
          {copied === "brief" ? "Copied" : "Copy brief"}
        </button>
        <button onClick={() => copy("q", questionsText)} className="rounded-lg border border-gray-400 px-3 py-2 text-sm">
          {copied === "q" ? "Copied" : "Copy questions"}
        </button>
      </div>
    </div>
  );
}
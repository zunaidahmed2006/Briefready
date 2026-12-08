import { BriefItem } from "@/lib/types";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function OriginalPanel({ text, items }: { text: string; items: BriefItem[] }) {
  const quoted = items.filter((i) => i.quote && i.status !== "missing");
  const map = new Map(quoted.map((i) => [i.quote!.toLowerCase(), i.status]));
  const parts = quoted.length
    ? text.split(new RegExp(`(${quoted.map((i) => esc(i.quote!)).join("|")})`, "gi"))
    : [text];

  return (
    <div className="rounded-xl border border-gray-300 bg-white p-4 text-gray-900">
      <h2 className="mb-2 text-sm font-medium">Original message</h2>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">
        {parts.map((p, i) => {
          const s = map.get(p.toLowerCase());
          if (!s) return <span key={i}>{p}</span>;
          return (
            <mark key={i} className={s === "confirmed" ? "bg-green-200 text-gray-900" : "bg-amber-200 text-gray-900"}>
              {p}
            </mark>
          );
        })}
      </p>
      <p className="mt-3 text-xs text-gray-500">Green = confirmed, amber = unclear.</p>
    </div>
  );
}
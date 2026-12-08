"use client";
import { useEffect, useState } from "react";
import { BriefItem } from "@/lib/types";
import PageHeader from "./PageHeader";

const KEY = "briefready:calendar";
const NOT_WORK = ["Deadline", "Budget"];

type Kind = "deliverable" | "checkin" | "deadline";
interface Entry {
  id: number;
  title: string;
  date: string;
  kind: Kind;
  done: boolean;
}

const KIND_LABEL: Record<Kind, string> = {
  deliverable: "Deliverable",
  checkin: "Client check-in",
  deadline: "Client deadline",
};
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function WorkCalendar({
  items,
  deadlineTask,
}: {
  items: BriefItem[];
  deadlineTask?: { title: string; date: string } | null;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [month, setMonth] = useState(new Date(2026, 0, 1));
  const [selected, setSelected] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Kind>("deliverable");
  const [note, setNote] = useState("");

  useEffect(() => {
    const n = new Date();
    setMonth(new Date(n.getFullYear(), n.getMonth(), 1));
    setSelected(iso(n));
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
  const data = JSON.parse(raw);
  if (Array.isArray(data)) setEntries(data);
}
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(entries));
    } catch {}
  }, [entries, loaded]);
  // Auto-add the client's deadline as a task (skipped if it is already there)
  useEffect(() => {
    if (!loaded || !deadlineTask) return;
    setEntries((prev) =>
      prev.some((e) => e.title === deadlineTask.title && e.date === deadlineTask.date)
        ? prev
        : [...prev, { id: Date.now(), title: deadlineTask.title, date: deadlineTask.date, kind: "deadline", done: false }]
    );
    const d = new Date(deadlineTask.date + "T00:00:00");
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelected(deadlineTask.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, deadlineTask?.title, deadlineTask?.date]);
  if (!loaded) return null;

  const y = month.getFullYear();
  const m = month.getMonth();
  const startDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(startDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const countOn = (date: string) => entries.filter((e) => e.date === date).length;
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);

  function add() {
    if (!title.trim() || !selected) return;
    setEntries([...entries, { id: Date.now(), title: title.trim(), date: selected, kind, done: false }]);
    setTitle("");
    setNote("");
  }

  function importBrief() {
    const fresh = items
      .filter((i) => i.status === "confirmed" && !NOT_WORK.includes(i.dimension))
      .map((i) => `${i.dimension}: ${i.quote}`)
      .filter((t) => !entries.some((e) => e.title === t));
    if (fresh.length === 0) {
      setNote("No new confirmed deliverables to import. Review a brief first.");
      return;
    }
    setEntries([
      ...entries,
      ...fresh.map((t, n) => ({ id: Date.now() + n, title: t, date: selected, kind: "deliverable" as const, done: false })),
    ]);
    setNote(`${fresh.length} imported on ${selected}. Change their dates by deleting and re-adding.`);
  }

  function pickDate(v: string) {
    setSelected(v);
    const d = new Date(v);
    if (!isNaN(d.getTime())) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  }

  return (
    <div className="text-stone-900">
      <PageHeader
        title="Freelancer Work Calendar"
        subtitle="Map confirmed deliverables onto working dates and keep track of upcoming client check-ins."
        action={
          <button
            onClick={importBrief}
            className="shrink-0 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-800"
          >
            Import Deliverables from Brief
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-4">
            <h2 className="text-xl font-medium">{month.toLocaleString("en", { month: "long", year: "numeric" })}</h2>
            <div className="flex gap-3 text-stone-600">
              <button onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Previous month" className="px-2 hover:text-stone-900">
                &lt;
              </button>
              <button onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Next month" className="px-2 hover:text-stone-900">
                &gt;
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="pb-1 text-center text-sm text-stone-500">
                {d}
              </div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <div key={i} className="h-20 rounded-lg bg-stone-50" />;
              const date = iso(new Date(y, m, d));
              const n = countOn(date);
              return (
                <button
                  key={i}
                  onClick={() => setSelected(date)}
                  className={`h-20 rounded-lg border p-2 text-left text-sm ${
                    selected === date ? "border-blue-500 bg-blue-50" : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <div className={selected === date ? "text-blue-600" : "text-stone-700"}>{d}</div>
                  {n > 0 && (
                    <div className="mt-3 font-mono text-xs text-stone-500">
                      {n} task{n > 1 ? "s" : ""}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-medium">Add Milestone or Check-in</h2>
              <span className="font-mono text-sm text-stone-500">{selected}</span>
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              placeholder="e.g., Wireframe client review call"
              className="w-full rounded-lg border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-stone-400"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="date"
                value={selected}
                onChange={(e) => pickDate(e.target.value)}
                className="rounded-lg border border-stone-200 px-3 py-2 font-mono text-sm"
              />
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as Kind)}
                className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <option value="deliverable">Deliverable</option>
                <option value="checkin">Client check-in</option>
                <option value="deadline">Client deadline</option>
              </select>
              <button
                onClick={add}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${
                  title.trim() ? "bg-stone-900 hover:bg-stone-800" : "bg-stone-400"
                }`}
              >
                + Add
              </button>
            </div>
            {note && <p className="mt-3 text-xs text-stone-500">{note}</p>}
          </div>

          <div className="rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-200 p-5">
              <h2 className="font-medium">Scheduled Timeline</h2>
              <span className="font-mono text-sm text-stone-500">{entries.length} items</span>
            </div>
            {sorted.length === 0 && <p className="p-5 text-sm text-stone-500">Nothing scheduled yet. Add a milestone or import from your brief.</p>}
            {sorted.map((e) => (
              <div key={e.id} className="flex items-start gap-3 border-b border-stone-100 p-4 last:border-b-0">
                <input
                  type="checkbox"
                  checked={e.done}
                  onChange={() => setEntries(entries.map((x) => (x.id === e.id ? { ...x, done: !x.done } : x)))}
                  className="mt-1 h-4 w-4"
                  aria-label={`Mark ${e.title} done`}
                />
                <div className="flex-1">
                  <div className={e.done ? "text-stone-400 line-through" : ""}>{e.title}</div>
                  <div className="font-mono text-xs text-stone-500">
                    {e.date} ·{" "}
                    <span className={e.kind === "checkin" ? "font-sans text-blue-600" : e.kind === "deadline" ? "font-sans text-red-600" : "font-sans"}>{KIND_LABEL[e.kind]}</span>
                  </div>
                </div>
                <button
                  onClick={() => setEntries(entries.filter((x) => x.id !== e.id))}
                  className="text-lg leading-none text-stone-400 hover:text-red-600"
                  aria-label={`Delete ${e.title}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
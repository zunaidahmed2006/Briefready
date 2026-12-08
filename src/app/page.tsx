"use client";
import { useEffect, useState } from "react";
import Navbar, { type Tab } from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import PasteBox from "@/components/PasteBox";
import OriginalPanel from "@/components/OriginalPanel";
import BriefPanel from "@/components/BriefPanel";
import UrgencyBanner from "@/components/UrgencyBanner";
import PricingTabs from "@/components/PricingTabs";
import WorkCalendar from "@/components/WorkCalendar";
import { ReviewResult } from "@/lib/types";
import { mockReview } from "@/lib/mock";
import { detectUrgency, detectDeadline, type DeadlineInfo } from "@/lib/urgency";

const KEY = "briefready:last";

export default function Home() {
  const [tab, setTab] = useState<Tab>("review");
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [deadline, setDeadline] = useState<DeadlineInfo | null>(null);

  // Restore the last brief after a refresh
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setText(d.text ?? "");
        setSubmitted(d.submitted ?? "");
        setResult(d.result ?? null);
      }
    } catch {}
  }, []);

  // Save the brief whenever it changes
  useEffect(() => {
    if (!result) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ text, submitted, result }));
    } catch {}
  }, [text, submitted, result]);

  // Read today's date only inside an effect, never during rendering
  useEffect(() => {
    setDeadline(submitted ? detectDeadline(submitted) : null);
  }, [submitted]);

  async function review() {
    setLoading(true);
    setNotice("");
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResult(data as ReviewResult);
    } catch (e) {
      setResult(await mockReview(text));
      setNotice(
        `AI review unavailable (${e instanceof Error ? e.message : "error"}). Showing the basic rule-based review instead.`
      );
    }
    setSubmitted(text);
    setLoading(false);
  }

  function newBrief() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setText("");
    setSubmitted("");
    setResult(null);
    setNotice("");
    setDeadline(null);
    setTab("review");
  }

  const deadlineTask =
    result && deadline ? { title: `Deadline: "${deadline.phrase}"`, date: deadline.date } : null;

  const empty = (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
      <p className="text-sm text-stone-600">Review a client request first. Its confirmed deliverables will show up here.</p>
      <button
        onClick={() => setTab("review")}
        className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
      >
        Go to Brief Review
      </button>
    </div>
  );

  return (
    <>
      <Navbar tab={tab} onTab={setTab} onNew={newBrief} />
      <main className="mx-auto max-w-6xl p-6">
        <section className={tab === "review" ? "space-y-5" : "hidden"}>
          <PageHeader
            title="Brief Review"
            subtitle="Paste a client request and see what is confirmed, unclear and missing."
          />
          <PasteBox value={text} onChange={setText} onSubmit={review} loading={loading} />
          {notice && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>
          )}
          {result && (
            <>
              <UrgencyBanner
                matches={detectUrgency(submitted)}
                deadline={deadline}
                aiQuote={result.urgency?.urgent ? result.urgency.quote : null}
              />
              <div className="grid items-start gap-6 md:grid-cols-2">
                <OriginalPanel text={submitted} items={result.items} />
                <BriefPanel result={result} onChange={setResult} />
              </div>
            </>
          )}
        </section>

        <section className={tab === "cost" ? "" : "hidden"}>
          <PageHeader
            title="Cost Estimate"
            subtitle="Price the confirmed deliverables with a rate card, then try a bargain offer."
          />
          {result ? <PricingTabs key={submitted} items={result.items} /> : empty}
        </section>

        <section className={tab === "calendar" ? "" : "hidden"}>
          <WorkCalendar items={result?.items ?? []} deadlineTask={deadlineTask} />
        </section>
      </main>
    </>
  );
}
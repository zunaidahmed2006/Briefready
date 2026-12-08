"use client";
import { useState } from "react";
import { BriefItem } from "@/lib/types";
import { parseBudget } from "@/lib/budget";

const CURRENCY = "₹"; // change to "$" if your rates are in dollars
const RATE_CARDS: Record<string, number> = { Student: 500, Freelancer: 1000, Agency: 2000 };
const DEFAULT_HOURS: Record<string, number> = {
  "Core deliverable": 20,
  "Page count and features": 10,
  "Content and assets": 4,
};
const NOT_WORK = ["Deadline", "Budget"];

// Placeholder hours. A stated page count scales the pages line (3 hrs per page)
function defaultHours(i: BriefItem): number {
  if (i.dimension === "Page count and features") {
    const m = i.quote?.match(/(\d+)\s*pages?/i);
    if (m) return Math.min(Number(m[1]) * 3, 60);
  }
  return DEFAULT_HOURS[i.dimension] ?? 2;
}

export default function CostEstimator({ items }: { items: BriefItem[] }) {
  const [rate, setRate] = useState(1000);
  const [hours, setHours] = useState<Record<string, number>>({});
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [bargain, setBargain] = useState(false);
  const [discount, setDiscount] = useState(10);
  const [budgetText, setBudgetText] = useState("");

  const fmt = (n: number) => `${CURRENCY}${Math.round(n).toLocaleString()}`;

  // Estimate
  const lines = items.filter((i) => i.status === "confirmed" && !NOT_WORK.includes(i.dimension));
  const hrs = (i: BriefItem) => hours[i.dimension] ?? defaultHours(i);
  const included = lines.filter((i) => !off[i.dimension]);
  const totalHours = included.reduce((s, i) => s + hrs(i), 0);
  const subtotal = totalHours * rate;
  const saving = bargain ? Math.round((subtotal * discount) / 100) : 0;
  const total = subtotal - saving;
  const effectiveRate = totalHours > 0 ? total / totalHours : 0;

  // Budget: read from the brief, or typed by the freelancer
  const budgetItem = items.find((i) => i.dimension === "Budget" && i.status !== "missing");
  const parsed = parseBudget(budgetItem?.quote ?? null);
  const typed = budgetText !== "";
  const amount = typed ? Number(budgetText) || 0 : parsed?.amount ?? 0;
  const kind = typed ? "max" : parsed?.kind ?? "exact";
  const hasBudget = amount > 0;
  const margin = kind === "around" ? Math.round(amount * 1.1) : amount;
  const state = !hasBudget ? "none" : total <= amount ? "within" : total <= margin ? "near" : "over";
  const currencyWarn = !typed && parsed?.currency && parsed.currency !== CURRENCY;
  const KIND_LABEL = { max: "treated as a ceiling", around: "treated as a target, 10% margin", exact: "treated as the budget" };

  const barColor = state === "within" ? "bg-green-500" : state === "near" ? "bg-amber-500" : "bg-red-500";
  const msgColor = state === "within" ? "text-green-700" : state === "near" ? "text-amber-700" : "text-red-700";

  // Fit-to-budget actions
  function fitHours() {
    if (!hasBudget || subtotal === 0) return;
    const keep = bargain ? 1 - discount / 100 : 1;
    const factor = amount / (subtotal * keep);
    if (factor >= 1) return;
    const next = { ...hours };
    included.forEach((i) => {
      next[i.dimension] = Math.max(1, Math.floor(hrs(i) * factor));
    });
    setHours(next);
  }

  function dropLines() {
    const price = (sum: number) => sum - (bargain ? Math.round((sum * discount) / 100) : 0);
    const next = { ...off };
    let sum = included.reduce((s, i) => s + hrs(i) * rate, 0);
    // Drop from the end of the list, but always keep the first deliverable
    const candidates = [...included].reverse().filter((i) => i !== lines[0]);
    for (const c of candidates) {
      if (price(sum) <= amount) break;
      next[c.dimension] = true;
      sum -= hrs(c) * rate;
    }
    setOff(next);
  }

  function neededDiscount(): number | null {
    if (!hasBudget) return null;
    for (let d = 1; d <= 30; d++) {
      if (subtotal - Math.round((subtotal * d) / 100) <= amount) return d;
    }
    return null;
  }
  const needed = neededDiscount();

  function applyDiscount() {
    if (needed === null) return;
    setBargain(true);
    setDiscount(needed);
  }

  function resetFit() {
    setHours({});
    setOff({});
    setBargain(false);
  }

  return (
    <div className="grid items-start gap-6 text-stone-900 lg:grid-cols-[1.4fr_1fr]">
      <div className="card">
        <div className="flex items-center justify-between border-b border-stone-200 p-5">
          <h2 className="font-medium">Deliverables</h2>
          <span className="font-mono text-sm text-stone-500">{lines.length} items</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-5 text-sm">
          <span className="mr-1 text-stone-500">Rate card</span>
          {Object.entries(RATE_CARDS).map(([name, r]) => (
            <button
              key={name}
              onClick={() => setRate(r)}
              aria-pressed={rate === r}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                rate === r ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 hover:bg-stone-50"
              }`}
            >
              {name}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <span className="text-stone-500">{CURRENCY}</span>
            <input
              type="number"
              min={0}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value) || 0)}
              className="w-24 rounded-xl border border-stone-200 px-2 py-1.5 font-mono text-sm"
              aria-label="Hourly rate"
            />
            <span className="text-stone-500">/hr</span>
          </div>
        </div>

        {lines.length === 0 && (
          <p className="p-5 text-sm text-stone-500">
            No confirmed deliverables yet, so there is nothing to price. Confirm items in Brief Review first.
          </p>
        )}

        {lines.map((i) => {
          const on = !off[i.dimension];
          return (
            <div
              key={i.dimension}
              className={`flex items-center gap-3 border-b border-stone-100 p-4 last:border-b-0 ${on ? "" : "opacity-40"}`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={(e) => setOff({ ...off, [i.dimension]: !e.target.checked })}
                className="h-4 w-4"
                aria-label={`Include ${i.dimension}`}
              />
              <div className="flex-1">
                <div className="text-sm">{i.dimension}</div>
                <div className="text-xs text-stone-500">Client said: "{i.quote}"</div>
              </div>
              <input
                type="number"
                min={0}
                value={hrs(i)}
                onChange={(e) => setHours({ ...hours, [i.dimension]: Number(e.target.value) || 0 })}
                className="w-16 rounded-xl border border-stone-200 px-2 py-1.5 text-center font-mono text-sm"
                aria-label={`Hours for ${i.dimension}`}
              />
              <span className="text-xs text-stone-500">hrs</span>
              <span className="w-24 text-right font-mono text-sm">{fmt(on ? hrs(i) * rate : 0)}</span>
            </div>
          );
        })}
      </div>

      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="mb-4 font-medium">Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-500">Total hours</span>
              <span className="font-mono">{totalHours}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Rate</span>
              <span className="font-mono">{fmt(rate)}/hr</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Subtotal</span>
              <span className="font-mono">{fmt(subtotal)}</span>
            </div>
            {bargain && (
              <div className="flex justify-between text-green-700">
                <span>Bargain discount ({discount}%)</span>
                <span className="font-mono">-{fmt(saving)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-500">Effective rate</span>
              <span className="font-mono">{fmt(effectiveRate)}/hr</span>
            </div>
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-stone-200 pt-4">
            <span className="text-sm text-stone-500">{bargain ? "Offer price" : "Total"}</span>
            <span className="font-mono text-3xl font-semibold">{fmt(total)}</span>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-1 font-medium">Client budget</h2>
          {parsed && !typed && (
            <p className="text-xs text-stone-500">
              Client said: "{budgetItem?.quote}" ({KIND_LABEL[kind]})
            </p>
          )}
          {!parsed && !typed && (
            <p className="text-xs text-stone-500">No clear budget amount in the message. Enter one to compare.</p>
          )}
          <div className="mt-3 flex items-center gap-1 text-sm">
            <span className="text-stone-500">{CURRENCY}</span>
            <input
              type="number"
              min={0}
              value={typed ? budgetText : parsed ? String(parsed.amount) : ""}
              onChange={(e) => setBudgetText(e.target.value)}
              placeholder="Enter a budget"
              className="w-40 rounded-xl border border-stone-200 px-2 py-1.5 font-mono text-sm"
              aria-label="Client budget"
            />
          </div>
          {currencyWarn && (
            <p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">
              The budget looks like {parsed?.currency}, but your rate card is in {CURRENCY}. Change the rates or the
              currency before trusting this comparison.
            </p>
          )}

          {hasBudget && (
            <div className="mt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${Math.min(100, (total / amount) * 100)}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span className="font-mono text-stone-500">
                  {fmt(total)} of {fmt(amount)}
                </span>
                <span className={`font-medium ${msgColor}`}>
                  {state === "within" && `${fmt(amount - total)} under budget`}
                  {state === "near" && `${fmt(total - amount)} above, inside the margin`}
                  {state === "over" && `Over budget by ${fmt(total - amount)}`}
                </span>
              </div>

              {(state === "over" || state === "near") && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-stone-500">Fit to budget</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={fitHours}
                      className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50"
                    >
                      Reduce hours
                    </button>
                    <button
                      onClick={dropLines}
                      className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50"
                    >
                      Drop last items
                    </button>
                    <button
                      onClick={applyDiscount}
                      disabled={needed === null}
                      className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50 disabled:opacity-40"
                    >
                      {needed === null ? "Discount alone is not enough" : `Offer ${needed}% discount`}
                    </button>
                  </div>
                </div>
              )}
              <button onClick={resetFit} className="mt-3 text-xs text-stone-500 underline">
                Reset estimate
              </button>
            </div>
          )}
        </div>

        <div className="card p-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={bargain} onChange={(e) => setBargain(e.target.checked)} className="h-4 w-4" />
            Bargain mode
          </label>
          <p className="mt-1 text-xs text-stone-500">
            Offer a discounted bundle, or untick a deliverable to drop it from the scope.
          </p>
          {bargain && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-stone-500">
                <span>Discount</span>
                <span className="font-mono">{discount}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-full"
                aria-label="Discount percentage"
              />
            </div>
          )}
        </div>

        <p className="text-xs text-stone-500">
          Hours are placeholder defaults. Edit them to match your own estimate. Pricing changes never alter the
          confirmed scope.
        </p>
      </div>
    </div>
  );
}
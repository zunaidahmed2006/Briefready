"use client";
import { useState } from "react";
import { BriefItem } from "@/lib/types";
import { parseBudget } from "@/lib/budget";

const CURRENCY = "₹"; // keep the same as in CostEstimator.tsx

type CompKey = "design" | "backend" | "domain" | "maintenance";

const COMPONENTS: { key: CompKey; label: string; detail: string }[] = [
  { key: "design", label: "Website design", detail: "UI design and responsive front-end pages" },
  { key: "backend", label: "Backend", detail: "Database, admin panel and server logic" },
  { key: "domain", label: "Domain and hosting", detail: "Domain name and hosting setup, first year" },
  { key: "maintenance", label: "Maintenance", detail: "Updates, fixes and support" },
];

interface Tier {
  id: string;
  name: string;
  tagline: string;
  includes: CompKey[];
}

const TIERS: Tier[] = [
  { id: "standard", name: "Standard", tagline: "Design only", includes: ["design"] },
  { id: "medium", name: "Medium", tagline: "Design and backend", includes: ["design", "backend"] },
  {
    id: "premium",
    name: "Premium",
    tagline: "Everything, with domain and maintenance",
    includes: ["design", "backend", "domain", "maintenance"],
  },
];

interface Prices {
  designBase: number;
  perPage: number;
  backend: number;
  domain: number;
  maintMonthly: number;
}

// Placeholder prices: edit them in the price list to match your own rates
const DEFAULT_PRICES: Prices = { designBase: 6000, perPage: 1000, backend: 10000, domain: 3000, maintMonthly: 500 };

export default function PackageEstimator({ items }: { items: BriefItem[] }) {
  const pageItem = items.find((i) => i.dimension === "Page count and features" && i.status === "confirmed");
  const statedPages = pageItem?.quote?.match(/(\d+)\s*pages?/i);

  const [prices, setPrices] = useState<Prices>(DEFAULT_PRICES);
  const [pages, setPages] = useState(statedPages ? Math.max(1, Number(statedPages[1])) : 3);
  const [months, setMonths] = useState(12);
  const [selected, setSelected] = useState("standard");
  const [budgetText, setBudgetText] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  const fmt = (n: number) => `${CURRENCY}${Math.round(n).toLocaleString()}`;

  // Budget: read from the brief, or typed by the freelancer
  const budgetItem = items.find((i) => i.dimension === "Budget" && i.status !== "missing");
  const parsed = parseBudget(budgetItem?.quote ?? null);
  const typed = budgetText !== "";
  const amount = typed ? Number(budgetText) || 0 : parsed?.amount ?? 0;
  const kind = typed ? "max" : parsed?.kind ?? "exact";
  const hasBudget = amount > 0;
  const limit = kind === "around" ? Math.round(amount * 1.1) : amount;
  const currencyWarn = !typed && parsed?.currency && parsed.currency !== CURRENCY;
  const KIND_LABEL = { max: "treated as a ceiling", around: "treated as a target, 10% margin", exact: "treated as the budget" };

  // Prices
  const compPrice = (k: CompKey, p = pages, m = months) =>
    k === "design"
      ? prices.designBase + prices.perPage * p
      : k === "backend"
      ? prices.backend
      : k === "domain"
      ? prices.domain
      : prices.maintMonthly * m;
  const tierPrice = (t: Tier, p = pages, m = months) => t.includes.reduce((s, k) => s + compPrice(k, p, m), 0);

  const labelFor = (k: CompKey) =>
    k === "design"
      ? `Website design (${pages} page${pages > 1 ? "s" : ""})`
      : k === "maintenance"
      ? `Maintenance (${months} month${months > 1 ? "s" : ""})`
      : COMPONENTS.find((c) => c.key === k)!.label;

  function status(price: number) {
    if (!hasBudget) return null;
    if (price <= amount) return { color: "text-green-700", text: `${fmt(amount - price)} under budget` };
    if (price <= limit) return { color: "text-amber-700", text: `${fmt(price - amount)} above, inside the margin` };
    return { color: "text-red-700", text: `${fmt(price - amount)} over budget` };
  }

  // The most complete package that fits the budget
  const recommended = hasBudget ? [...TIERS].reverse().find((t) => tierPrice(t) <= limit) ?? null : null;

  // Ways to bring an over-budget package back under the budget
  function fitOptions(t: Tier) {
    const opts: { label: string; apply: () => void }[] = [];

    if (t.includes.includes("maintenance")) {
      let fitM: number | null = null;
      for (let m = months - 1; m >= 3; m--) {
        if (tierPrice(t, pages, m) <= amount) {
          fitM = m;
          break;
        }
      }
      if (fitM !== null) {
        const m = fitM;
        opts.push({
          label: `Fit with ${m} months of maintenance`,
          apply: () => {
            setMonths(m);
            setSelected(t.id);
            setNote(`Maintenance shortened to ${m} months to fit the budget. Confirm this with the client.`);
          },
        });
      }
    }

    let fitP: number | null = null;
    for (let p = pages - 1; p >= 1; p--) {
      if (tierPrice(t, p, months) <= amount) {
        fitP = p;
        break;
      }
    }
    if (fitP !== null) {
      const p = fitP;
      opts.push({
        label: `Fit with ${p} page${p > 1 ? "s" : ""}`,
        apply: () => {
          setPages(p);
          setSelected(t.id);
          setNote(`Scope trimmed to ${p} page${p > 1 ? "s" : ""} to fit the budget. The client asked for more, so confirm this with them.`);
        },
      });
    }
    return opts;
  }

  function autoFit() {
    if (!hasBudget) return;
    if (recommended) {
      setSelected(recommended.id);
      setNote(`${recommended.name} is the most complete package that fits ${fmt(amount)}.`);
      return;
    }
    const cheapest = TIERS[0];
    let fitP: number | null = null;
    for (let p = pages - 1; p >= 1; p--) {
      if (tierPrice(cheapest, p, months) <= amount) {
        fitP = p;
        break;
      }
    }
    setSelected(cheapest.id);
    if (fitP !== null) {
      setPages(fitP);
      setNote(`Standard fits only if the scope drops to ${fitP} page${fitP > 1 ? "s" : ""}. Confirm this with the client.`);
    } else {
      setNote("The budget is below even the cheapest package. Ask the client to raise it or cut the scope.");
    }
  }

  // Quote for the selected package
  const sel = TIERS.find((t) => t.id === selected) ?? TIERS[0];
  const lines = sel.includes.map((k) => ({ key: k, price: compPrice(k) }));
  const total = tierPrice(sel);
  const pay = [
    { label: "40% to start", pct: 0.4 },
    { label: "30% at design approval", pct: 0.3 },
    { label: "30% on delivery", pct: 0.3 },
  ];

  async function copyQuote() {
    const text = [
      `QUOTE: ${sel.name} (${sel.tagline})`,
      "",
      ...lines.map((l) => `- ${labelFor(l.key)}: ${fmt(l.price)}`),
      "",
      `Total: ${fmt(total)}`,
      "",
      "Suggested payments:",
      ...pay.map((p) => `- ${p.label}: ${fmt(total * p.pct)}`),
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const field = (label: string, key: keyof Prices) => (
    <label key={key} className="flex items-center justify-between gap-3 text-sm">
      <span className="text-stone-600">{label}</span>
      <input
        type="number"
        min={0}
        value={prices[key]}
        onChange={(e) => setPrices({ ...prices, [key]: Number(e.target.value) || 0 })}
        className="w-28 rounded-xl border border-stone-200 px-2 py-1.5 text-right font-mono text-sm"
      />
    </label>
  );

  return (
    <div className="space-y-6 text-stone-900">
      <div className="card p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-medium">Client budget</h2>
            {parsed && !typed ? (
              <p className="text-xs text-stone-500">
                Client said: "{budgetItem?.quote}" ({KIND_LABEL[kind]})
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                {typed ? "Using the budget you entered." : "No clear budget amount in the message. Enter one to compare."}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-stone-500">{CURRENCY}</span>
            <input
              type="number"
              min={0}
              value={typed ? budgetText : parsed ? String(parsed.amount) : ""}
              onChange={(e) => setBudgetText(e.target.value)}
              placeholder="Enter a budget"
              className="w-36 rounded-xl border border-stone-200 px-2 py-1.5 font-mono text-sm"
              aria-label="Client budget"
            />
            <button
              onClick={autoFit}
              disabled={!hasBudget}
              className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-40"
            >
              Adjust plan to budget
            </button>
          </div>
        </div>
        {currencyWarn && (
          <p className="mt-3 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">
            The budget looks like {parsed?.currency}, but your prices are in {CURRENCY}. Change the prices or the
            currency before trusting this comparison.
          </p>
        )}
        {note && (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">{note}</p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {TIERS.map((t) => {
          const price = tierPrice(t);
          const st = status(price);
          const opts = hasBudget && price > limit ? fitOptions(t) : [];
          const isSel = t.id === selected;
          return (
            <div key={t.id} className={`card flex flex-col p-5 ${isSel ? "ring-2 ring-stone-900" : ""}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">{t.name}</h3>
                {recommended?.id === t.id && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                    Best fit
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500">{t.tagline}</p>
              <div className="mt-3 font-mono text-3xl font-semibold">{fmt(price)}</div>
              {st && <p className={`mt-1 text-xs font-medium ${st.color}`}>{st.text}</p>}

              <ul className="mt-4 space-y-1.5 text-sm">
                {COMPONENTS.map((c) => {
                  const has = t.includes.includes(c.key);
                  return (
                    <li key={c.key} className={has ? "" : "text-stone-400"}>
                      <span className="mr-2 font-mono">{has ? "✓" : "–"}</span>
                      {c.label}
                    </li>
                  );
                })}
              </ul>

              {opts.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-stone-200 pt-3">
                  {opts.map((o) => (
                    <button
                      key={o.label}
                      onClick={o.apply}
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50"
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => setSelected(t.id)}
                className={`mt-auto rounded-xl px-4 py-2 text-sm font-medium ${
                  isSel ? "bg-stone-900 text-white" : "border border-stone-300 hover:bg-stone-50"
                } ${opts.length > 0 ? "mt-4" : "mt-5"}`}
              >
                {isSel ? "Selected" : "Choose " + t.name}
              </button>
            </div>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-1 font-medium">Quote: {sel.name}</h2>
          <p className="mb-4 text-xs text-stone-500">{sel.tagline}</p>
          <div className="space-y-2 text-sm">
            {lines.map((l) => (
              <div key={l.key} className="flex justify-between gap-3">
                <span>
                  {labelFor(l.key)}
                  <span className="block text-xs text-stone-500">
                    {COMPONENTS.find((c) => c.key === l.key)!.detail}
                  </span>
                </span>
                <span className="font-mono">{fmt(l.price)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-stone-200 pt-4">
            <span className="text-sm text-stone-500">Total</span>
            <span className="font-mono text-3xl font-semibold">{fmt(total)}</span>
          </div>
          <div className="mt-4 space-y-1 text-xs text-stone-600">
            <p className="font-medium text-stone-500">Suggested payments</p>
            {pay.map((p) => (
              <div key={p.label} className="flex justify-between">
                <span>{p.label}</span>
                <span className="font-mono">{fmt(total * p.pct)}</span>
              </div>
            ))}
          </div>
          <button
            onClick={copyQuote}
            className="mt-5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            {copied ? "Copied" : "Copy quote"}
          </button>
        </div>

        <div className="card space-y-3 p-6">
          <h2 className="mb-1 font-medium">Price list</h2>
          <p className="text-xs text-stone-500">Placeholder prices. Edit them to match your own rates.</p>
          {field("Design base price", "designBase")}
          {field("Per page", "perPage")}
          {field("Backend", "backend")}
          {field("Domain and hosting", "domain")}
          {field("Maintenance per month", "maintMonthly")}
          <div className="space-y-3 border-t border-stone-200 pt-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-stone-600">Pages</span>
              <input
                type="number"
                min={1}
                value={pages}
                onChange={(e) => setPages(Math.max(1, Number(e.target.value) || 1))}
                className="w-28 rounded-xl border border-stone-200 px-2 py-1.5 text-right font-mono text-sm"
              />
            </label>
            <p className="text-xs text-stone-500">
              {statedPages ? `Client said: "${pageItem?.quote}"` : "Page count not stated in the message. Using 3. Edit it."}
            </p>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-stone-600">Maintenance months</span>
              <input
                type="number"
                min={1}
                value={months}
                onChange={(e) => setMonths(Math.max(1, Number(e.target.value) || 1))}
                className="w-28 rounded-xl border border-stone-200 px-2 py-1.5 text-right font-mono text-sm"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
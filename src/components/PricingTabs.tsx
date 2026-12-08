"use client";
import { useState } from "react";
import { BriefItem } from "@/lib/types";
import CostEstimator from "./CostEstimator";
import PackageEstimator from "./PackageEstimator";

type Mode = "packages" | "hourly";

export default function PricingTabs({ items }: { items: BriefItem[] }) {
  const [mode, setMode] = useState<Mode>("packages");

  const btn = (m: Mode, label: string) => (
    <button
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`rounded-lg px-4 py-1.5 ${mode === m ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-50"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="inline-flex gap-1 rounded-xl border border-stone-200 bg-white p-1 text-sm">
        {btn("packages", "Packages")}
        {btn("hourly", "Hourly")}
      </div>
      <div className={mode === "packages" ? "" : "hidden"}>
        <PackageEstimator items={items} />
      </div>
      <div className={mode === "hourly" ? "" : "hidden"}>
        <CostEstimator items={items} />
      </div>
    </div>
  );
}
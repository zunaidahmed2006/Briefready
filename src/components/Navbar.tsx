export type Tab = "review" | "cost" | "calendar";

const TABS: { id: Tab; label: string }[] = [
  { id: "review", label: "Brief Review" },
  { id: "cost", label: "Cost Estimate" },
  { id: "calendar", label: "Work Calendar" },
];

interface Props {
  tab: Tab;
  onTab: (t: Tab) => void;
  onNew: () => void;
}

export default function Navbar({ tab, onTab, onNew }: Props) {
  return (
    <nav className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <span className="text-xl font-semibold tracking-tight text-stone-900">BriefReady</span>
        <div className="flex items-center gap-5 text-sm sm:gap-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              className={`border-b-2 pb-1 ${
                tab === t.id
                  ? "border-stone-900 font-medium text-stone-900"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={onNew}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
        >
          New Brief
        </button>
      </div>
    </nav>
  );
}
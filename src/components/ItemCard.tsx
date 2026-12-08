import { BriefItem, Status } from "@/lib/types";

const STYLE: Record<Status, string> = {
  confirmed: "border-green-300 bg-green-50",
  unclear: "border-amber-300 bg-amber-50",
  missing: "border-gray-300 bg-gray-50",
};

export default function ItemCard({ item, onChange }: { item: BriefItem; onChange: (i: BriefItem) => void }) {
  return (
    <div className={`rounded-lg border p-3 text-sm text-gray-900 ${STYLE[item.status]}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{item.dimension}</span>
        <select
          value={item.status}
          onChange={(e) => onChange({ ...item, status: e.target.value as Status })}
          className="rounded border border-gray-300 bg-white px-1 py-0.5 text-xs"
        >
          <option value="confirmed">Confirmed</option>
          <option value="unclear">Unclear</option>
          <option value="missing">Missing</option>
        </select>
      </div>
      <p className="mt-1 text-xs text-gray-600">
        {item.quote ? `Client said: "${item.quote}"` : "Not mentioned in the request"}
      </p>
      <input
        value={item.action}
        onChange={(e) => onChange({ ...item, action: e.target.value })}
        className="mt-2 w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs"
      />
    </div>
  );
}
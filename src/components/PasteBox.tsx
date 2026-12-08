interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
}

export default function PasteBox({ value, onChange, onSubmit, loading }: Props) {
  return (
    <div className="rounded-xl border border-gray-300 bg-white p-4 text-gray-900">
      <label className="mb-2 block text-sm font-medium">Paste the client's message</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={3000}
        rows={6}
        placeholder="e.g. Build a modern website quickly"
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />
      <p className="mt-1 text-xs text-gray-500">
        Tip: remove client names and phone numbers before pasting. ({value.length}/3000)
      </p>
      <button
        onClick={onSubmit}
        disabled={loading || value.trim().length < 5}
        className="mt-3 rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        {loading ? "Reviewing..." : "Review request"}
      </button>
    </div>
  );
}
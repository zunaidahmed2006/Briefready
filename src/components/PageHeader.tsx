import type { ReactNode } from "react";

interface Props {
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export default function PageHeader({ title, subtitle, action }: Props) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-b border-stone-200 pb-5 text-stone-900">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-stone-600">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
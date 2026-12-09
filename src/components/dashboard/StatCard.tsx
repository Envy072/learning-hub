import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: ReactNode;
  children?: ReactNode;
}

export function StatCard({ label, value, icon: Icon, hint, children }: StatCardProps) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        {/* Reserve two lines on small screens so numbers line up across cards when labels wrap. */}
        <p className="min-h-10 text-sm font-medium text-slate-600 sm:min-h-0">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700" aria-hidden="true">
          <Icon className="h-[1.125rem] w-[1.125rem]" />
        </span>
      </div>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {children}
    </Card>
  );
}

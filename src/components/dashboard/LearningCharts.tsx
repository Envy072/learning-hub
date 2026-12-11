import { useId, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, Rectangle, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { RectangleProps } from 'recharts';
import { Table2 } from 'lucide-react';
import type { WeeklyActivity } from '../../data/activity';

const NAVY = '#2e4c86';
const GRID = '#e2e8f0';
const AXIS_TEXT = '#64748b';

interface TooltipPayload {
  value?: number | string;
  payload?: Record<string, unknown>;
}

function ChartTooltip({ active, payload, label, unit }: { active?: boolean; payload?: TooltipPayload[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-raised">
      <p className="font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
        {payload[0].value}
        {unit}
      </p>
    </div>
  );
}

interface DataTableProps {
  caption: string;
  headers: [string, string];
  rows: Array<[string, string]>;
}

function DataTable({ caption, headers, rows }: DataTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-xs text-slate-500">
            <th scope="col" className="py-2 font-medium">
              {headers[0]}
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              {headers[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-b border-slate-100 last:border-0">
              <th scope="row" className="py-1.5 font-normal text-slate-700">
                {a}
              </th>
              <td className="py-1.5 text-right font-medium text-slate-900 tabular-nums">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableToggle({ showTable, onToggle, controls }: { showTable: boolean; onToggle: () => void; controls: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showTable}
      aria-controls={controls}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap text-slate-600 hover:bg-slate-100"
    >
      <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
      {showTable ? 'Show chart' : 'Show table'}
    </button>
  );
}

export function WeeklyActivityChart({ data, weeklyGoal }: { data: WeeklyActivity[]; weeklyGoal: number }) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  const total = data.reduce((t, d) => t + d.minutes, 0);
  const average = Math.round(total / Math.max(1, data.length));
  const gradientId = `activity-fill-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <figure aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <figcaption id={`${id}-title`} className="text-sm font-semibold text-slate-900">
            Weekly learning time
          </figcaption>
          <p className="text-xs text-slate-500">
            Average {average} min/week · goal {weeklyGoal} min
          </p>
        </div>
        <TableToggle showTable={showTable} onToggle={() => setShowTable((s) => !s)} controls={`${id}-body`} />
      </div>
      <div id={`${id}-body`}>
        {showTable ? (
          <DataTable caption="Minutes of learning per week" headers={['Week starting', 'Minutes']} rows={data.map((d) => [d.week, `${d.minutes} min`])} />
        ) : (
          <div className="h-52" role="img" aria-label={`Area chart of weekly learning minutes over ${data.length} weeks, averaging ${average} minutes against a goal of ${weeklyGoal} minutes.`}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 200 }}>
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={NAVY} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={NAVY} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} interval="preserveStartEnd" />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} width={48} />
                <Tooltip content={<ChartTooltip unit=" min" />} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }} />
                <ReferenceLine
                  y={weeklyGoal}
                  ifOverflow="extendDomain"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  label={{ value: `Goal ${weeklyGoal} min`, position: 'insideTopLeft', fill: AXIS_TEXT, fontSize: 11 }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke={NAVY}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </figure>
  );
}

export interface CategoryProgress {
  category: string;
  progress: number;
}

export function CategoryProgressChart({ data }: { data: CategoryProgress[] }) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  return (
    <figure aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <figcaption id={`${id}-title`} className="text-sm font-semibold text-slate-900">
            Progress by category
          </figcaption>
          <p className="text-xs text-slate-500">Average completion of your enrolled courses</p>
        </div>
        <TableToggle showTable={showTable} onToggle={() => setShowTable((s) => !s)} controls={`${id}-body`} />
      </div>
      <div id={`${id}-body`}>
        {data.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">Enrol in a course to see progress by category.</p>
        ) : showTable ? (
          <DataTable caption="Average progress by category" headers={['Category', 'Progress']} rows={data.map((d) => [d.category, `${d.progress}%`])} />
        ) : (
          <div
            style={{ height: Math.max(140, data.length * 36 + 24) }}
            role="img"
            aria-label={`Bar chart of average progress by category: ${data.map((d) => `${d.category} ${d.progress}%`).join(', ')}.`}
          >
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 200 }}>
              <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={8}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} unit="%" />
                <YAxis type="category" dataKey="category" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} width={112} />
                <Tooltip content={<ChartTooltip unit="%" />} cursor={{ fill: '#f1f5f9' }} />
                <Bar
                  dataKey="progress"
                  fill={NAVY}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                  // A custom shape keeps zero-width (0%) entries, which Recharts otherwise drops along with their
                  // value label. Rectangle draws nothing at width 0, so no misleading stub bar appears.
                  shape={(props: RectangleProps) => <Rectangle {...props} />}
                >
                  {/* Value labels make every category readable, including 0% rows that have no visible bar. */}
                  <LabelList dataKey="progress" position="right" formatter={(v) => `${v}%`} fill="#334155" fontSize={11} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </figure>
  );
}

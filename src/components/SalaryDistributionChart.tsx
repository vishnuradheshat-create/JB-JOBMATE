import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Vacancy } from '../types/jobmate';
import {
  VacancySalaryBenchmarkItem,
  computeSharedVacancySalaryBenchmark,
  formatINR,
} from '../utils/matching';

interface SalaryDistributionChartProps {
  vacancies: Vacancy[];
  draftSalary?: number | null;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: VacancySalaryBenchmarkItem }>;
}

function BenchmarkTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }
  const item = payload[0].payload;
  const deltaSign = item.deltaFromAverage >= 0 ? '+' : '-';
  const absDelta = Math.abs(item.deltaFromAverage);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm text-xs space-y-1.5 max-w-[240px]">
      <p className="font-display font-bold text-slate-900 leading-snug">
        {item.fullTitle}
      </p>
      <p className="text-slate-600">
        {item.company} · {item.city} · {item.splitPolicyLabel}
      </p>
      <div className="pt-1.5 border-t border-slate-100 space-y-0.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-600">Full Role Pay:</span>
          <strong className="text-slate-900">{formatINR(item.monthlySalary)}/mo</strong>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-600">50/50 Partner Share:</span>
          <span className="text-indigo-700 font-semibold">
            {formatINR(item.perPartnerEstimate)}/mo
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-600">vs Platform Avg:</span>
          <span
            className={`font-semibold ${
              item.isAboveAverage ? 'text-emerald-700' : 'text-orange-700'
            }`}
          >
            {deltaSign}
            {formatINR(absDelta)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SalaryDistributionChart({
  vacancies,
  draftSalary,
}: SalaryDistributionChartProps) {
  const benchmark = computeSharedVacancySalaryBenchmark(vacancies);

  const hasValidDraft =
    typeof draftSalary === 'number' && Number.isFinite(draftSalary) && draftSalary >= 5000;
  const draftDelta =
    hasValidDraft && benchmark.platformAverage > 0
      ? Math.round(draftSalary - benchmark.platformAverage)
      : null;

  return (
    <section
      data-testid="salary-distribution-chart"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600 shrink-0" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Shared Vacancy Salary Benchmark
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Full-role monthly compensation across {benchmark.activeCount} active job-sharing listings compared against the platform average.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs shrink-0">
          <div>
            <span className="text-slate-500 block">Platform Average</span>
            <span
              data-testid="benchmark-platform-avg"
              className="font-mono tabular-nums text-base font-bold text-orange-600"
            >
              {benchmark.activeCount > 0 ? `${formatINR(benchmark.platformAverage)}/mo` : '—'}
            </span>
          </div>
          <div className="h-7 w-px bg-slate-200 hidden sm:block" />
          <div>
            <span className="text-slate-500 block">Salary Range</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
              {benchmark.activeCount > 0
                ? `${formatINR(benchmark.lowestSalary)} – ${formatINR(benchmark.highestSalary)}`
                : 'No active listings'}
            </span>
          </div>
          {draftDelta !== null && (
            <>
              <div className="h-7 w-px bg-slate-200 hidden sm:block" />
              <div>
                <span className="text-slate-500 block">Draft vs Average</span>
                <span
                  data-testid="benchmark-draft-delta"
                  className={`font-mono tabular-nums text-sm font-bold ${
                    draftDelta >= 0 ? 'text-emerald-700' : 'text-indigo-700'
                  }`}
                >
                  {draftDelta >= 0 ? '+' : '-'}
                  {formatINR(Math.abs(draftDelta))}/mo
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {benchmark.items.length === 0 ? (
        <div className="py-10 text-center space-y-2 border-t border-slate-200">
          <p className="text-sm font-semibold text-slate-900">
            No active job-sharing vacancies to benchmark yet
          </p>
          <p className="text-xs text-slate-600">
            Publish a job-sharing or split-friendly vacancy using the form below to populate salary benchmarks.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full h-[270px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={benchmark.items}
                margin={{ top: 18, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                  tickFormatter={(val: number) => `₹${Math.round(val / 1000)}k`}
                />
                <Tooltip
                  content={<BenchmarkTooltip />}
                  cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                />
                <ReferenceLine
                  y={benchmark.platformAverage}
                  stroke="#ea580c"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                />
                <Bar
                  dataKey="monthlySalary"
                  name="Monthly Salary"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                  isAnimationActive={false}
                >
                  {benchmark.items.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.isAboveAverage ? '#059669' : '#4f46e5'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-emerald-600 inline-block" aria-hidden="true" />
              <span>At or above platform average</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-indigo-600 inline-block" aria-hidden="true" />
              <span>Below platform average</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 border-t-2 border-dashed border-orange-600 inline-block" aria-hidden="true" />
              <span>Platform average benchmark ({formatINR(benchmark.platformAverage)}/mo)</span>
            </span>
          </div>
        </>
      )}
    </section>
  );
}

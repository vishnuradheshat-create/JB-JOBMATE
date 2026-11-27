import { Calculator, Calendar, Clock, Minus, Plus } from 'lucide-react';
import { ProportionalSalarySplit, formatINR } from '../utils/matching';

interface SalarySplitCalculatorProps {
  partnerAName: string;
  partnerADaysCount: number;
  partnerBName: string;
  partnerBDaysCount: number;
  roleTitle: string;
  roleTotalMonthlySalary: number;
  roleStandardWeeklyHours: number;
  hoursA: number;
  hoursB: number;
  shiftStartA: string;
  shiftEndA: string;
  shiftStartB: string;
  shiftEndB: string;
  proposedStartDate: string;
  handoverTime: string;
  split: ProportionalSalarySplit;
  hoursError?: string;
  scheduleError?: string;
  onChangeHoursA: (hours: number) => void;
  onChangeHoursB: (hours: number) => void;
  onChangeShiftA: (start: string, end: string) => void;
  onChangeShiftB: (start: string, end: string) => void;
  onChangeStartDate: (date: string) => void;
  onChangeHandoverTime: (time: string) => void;
  onApplyPreset: (nextHoursA: number, nextHoursB: number) => void;
}

export function SalarySplitCalculator({
  partnerAName,
  partnerADaysCount,
  partnerBName,
  partnerBDaysCount,
  roleTitle,
  roleTotalMonthlySalary,
  roleStandardWeeklyHours,
  hoursA,
  hoursB,
  shiftStartA,
  shiftEndA,
  shiftStartB,
  shiftEndB,
  proposedStartDate,
  handoverTime,
  split,
  hoursError,
  scheduleError,
  onChangeHoursA,
  onChangeHoursB,
  onChangeShiftA,
  onChangeShiftB,
  onChangeStartDate,
  onChangeHandoverTime,
  onApplyPreset,
}: SalarySplitCalculatorProps) {
  const firstNameA = partnerAName.split(' ')[0];
  const firstNameB = partnerBName.split(' ')[0];

  const daysHoursA = Math.max(4, partnerADaysCount * 8);
  const daysHoursB = Math.max(4, partnerBDaysCount * 8);
  const equalHalfA = Math.round(roleStandardWeeklyHours / 2);
  const equalHalfB = roleStandardWeeklyHours - equalHalfA;
  const split60A = Math.round(roleStandardWeeklyHours * 0.6);
  const split60B = roleStandardWeeklyHours - split60A;
  const split40A = Math.round(roleStandardWeeklyHours * 0.4);
  const split40B = roleStandardWeeklyHours - split40A;

  const presets = [
    {
      id: 'days',
      label: `Schedule Match (${daysHoursA}h/${daysHoursB}h)`,
      a: daysHoursA,
      b: daysHoursB,
    },
    {
      id: '50-50',
      label: `50/50 (${equalHalfA}h/${equalHalfB}h)`,
      a: equalHalfA,
      b: equalHalfB,
    },
    {
      id: '60-40',
      label: `60/40 (${split60A}h/${split60B}h)`,
      a: split60A,
      b: split60B,
    },
    {
      id: '40-60',
      label: `40/60 (${split40A}h/${split40B}h)`,
      a: split40A,
      b: split40B,
    },
  ];

  const activePresetId = presets.find((p) => p.a === hoursA && p.b === hoursB)?.id ?? null;

  const handleNumberInput = (raw: string, onChange: (val: number) => void) => {
    if (raw.trim() === '') {
      onChange(0);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(0, Math.min(60, Math.round(parsed))));
    }
  };

  return (
    <div className="pt-6 border-t border-slate-200 space-y-5">
      {/* Header & Role Total */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Proportional Salary Split Calculator
            </h3>
          </div>
          <p className="text-xs text-slate-600">
            Adjust shift times or weekly working hours for each partner to see exact monthly earnings from{' '}
            <strong className="text-slate-800">{roleTitle}</strong>&apos;s{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {formatINR(roleTotalMonthlySalary)}/mo
            </span>{' '}
            total pay.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <span className="font-mono tabular-nums text-sm font-bold text-indigo-700 block">
            {split.totalHours} total hrs/wk
          </span>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            {split.effectiveHourlyRate > 0
              ? `~${formatINR(split.effectiveHourlyRate)}/hr equivalent`
              : 'Set working hours'}
          </span>
        </div>
      </div>

      {/* Proposed Start Date & Weekly Handover Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div className="space-y-1">
          <label
            htmlFor="joint-start-date"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Proposed Start Date</span>
          </label>
          <input
            id="joint-start-date"
            type="date"
            value={proposedStartDate}
            onChange={(e) => onChangeStartDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="joint-handover-time"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mid-Week Handover Sync Time</span>
          </label>
          <input
            id="joint-handover-time"
            type="time"
            value={handoverTime}
            onChange={(e) => onChangeHandoverTime(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Quick Schedule Presets */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hours split presets">
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.a, preset.b)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Two-Column Partner Hours & Shift Time Adjusters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0 md:divide-x md:divide-slate-200">
        {/* Partner A Controls */}
        <div className="md:pr-6 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-800">Partner A Schedule &amp; Hours</p>
              <p className="text-sm font-bold text-slate-900">{partnerAName}</p>
            </div>
            <div className="text-right shrink-0">
              <span
                data-testid="calc-payout-a"
                className="font-mono tabular-nums text-lg font-bold text-emerald-700 block leading-tight"
              >
                {formatINR(split.shareA)}/mo
              </span>
              <span
                data-testid="calc-percent-a"
                className="font-mono tabular-nums text-xs font-semibold text-slate-600"
              >
                {split.percentA}% of role pay
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="shift-start-a" className="block text-[11px] font-medium text-slate-600">
                Shift Start
              </label>
              <input
                id="shift-start-a"
                type="time"
                value={shiftStartA}
                onChange={(e) => onChangeShiftA(e.target.value, shiftEndA)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="shift-end-a" className="block text-[11px] font-medium text-slate-600">
                Shift End
              </label>
              <input
                id="shift-end-a"
                type="time"
                value={shiftEndA}
                onChange={(e) => onChangeShiftA(shiftStartA, e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="calc-hours-a" className="text-xs font-medium text-slate-700">
                {firstNameA}&apos;s weekly hours
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Decrease ${partnerAName} hours`}
                  onClick={() => onChangeHoursA(Math.max(1, hoursA - 1))}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="calc-hours-a"
                  type="number"
                  min={0}
                  max={60}
                  step={1}
                  value={hoursA}
                  onChange={(e) => handleNumberInput(e.target.value, onChangeHoursA)}
                  className="w-14 px-2 py-1.5 text-sm font-mono tabular-nums font-semibold text-center bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label={`Increase ${partnerAName} hours`}
                  onClick={() => onChangeHoursA(Math.min(60, hoursA + 1))}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <input
              id="calc-hours-a-range"
              type="range"
              min={1}
              max={48}
              step={1}
              aria-label={`${partnerAName} weekly hours slider`}
              value={Math.max(1, Math.min(48, hoursA))}
              onChange={(e) => onChangeHoursA(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {hoursA} hrs/wk across {partnerADaysCount} days
          </p>
        </div>

        {/* Partner B Controls */}
        <div className="pt-5 border-t border-slate-200 md:pt-0 md:border-t-0 md:pl-6 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-indigo-800">Partner B Schedule &amp; Hours</p>
              <p className="text-sm font-bold text-slate-900">{partnerBName}</p>
            </div>
            <div className="text-right shrink-0">
              <span
                data-testid="calc-payout-b"
                className="font-mono tabular-nums text-lg font-bold text-indigo-700 block leading-tight"
              >
                {formatINR(split.shareB)}/mo
              </span>
              <span
                data-testid="calc-percent-b"
                className="font-mono tabular-nums text-xs font-semibold text-slate-600"
              >
                {split.percentB}% of role pay
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="shift-start-b" className="block text-[11px] font-medium text-slate-600">
                Shift Start
              </label>
              <input
                id="shift-start-b"
                type="time"
                value={shiftStartB}
                onChange={(e) => onChangeShiftB(e.target.value, shiftEndB)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="shift-end-b" className="block text-[11px] font-medium text-slate-600">
                Shift End
              </label>
              <input
                id="shift-end-b"
                type="time"
                value={shiftEndB}
                onChange={(e) => onChangeShiftB(shiftStartB, e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="calc-hours-b" className="text-xs font-medium text-slate-700">
                {firstNameB}&apos;s weekly hours
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Decrease ${partnerBName} hours`}
                  onClick={() => onChangeHoursB(Math.max(1, hoursB - 1))}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="calc-hours-b"
                  type="number"
                  min={0}
                  max={60}
                  step={1}
                  value={hoursB}
                  onChange={(e) => handleNumberInput(e.target.value, onChangeHoursB)}
                  className="w-14 px-2 py-1.5 text-sm font-mono tabular-nums font-semibold text-center bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label={`Increase ${partnerBName} hours`}
                  onClick={() => onChangeHoursB(Math.min(60, hoursB + 1))}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <input
              id="calc-hours-b-range"
              type="range"
              min={1}
              max={48}
              step={1}
              aria-label={`${partnerBName} weekly hours slider`}
              value={Math.max(1, Math.min(48, hoursB))}
              onChange={(e) => onChangeHoursB(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {hoursB} hrs/wk across {partnerBDaysCount} days
          </p>
        </div>
      </div>

      {/* Proportional Distribution Bar */}
      <div className="space-y-2">
        <div
          className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100"
          role="img"
          aria-label={`Salary split: ${firstNameA} receives ${split.percentA}% (${formatINR(split.shareA)}) and ${firstNameB} receives ${split.percentB}% (${formatINR(split.shareB)})`}
        >
          <div
            className="bg-emerald-600 transition-[width] duration-200 ease-out"
            style={{ width: `${split.percentA}%` }}
          />
          <div
            className="bg-indigo-600 transition-[width] duration-200 ease-out"
            style={{ width: `${split.percentB}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
          <span className="text-emerald-700 font-semibold">
            {firstNameA}: {formatINR(split.shareA)} ({split.percentA}%)
          </span>
          <span className="text-slate-600">
            Combined Total: <strong className="text-slate-900">{formatINR(split.totalMonthlySalary)}/mo</strong>
          </span>
          <span className="text-indigo-700 font-semibold">
            {firstNameB}: {formatINR(split.shareB)} ({split.percentB}%)
          </span>
        </div>
      </div>

      {scheduleError || hoursError ? (
        <p role="alert" className="text-xs text-rose-700 font-medium">
          {scheduleError || hoursError}
        </p>
      ) : (
        <p className="text-xs text-slate-500">
          {split.totalHours === roleStandardWeeklyHours
            ? `Matches the ${roleStandardWeeklyHours} hrs/wk standard schedule for this shared position.`
            : `Combined ${split.totalHours} hrs/wk (standard role schedule is ${roleStandardWeeklyHours} hrs/wk). Proportional payouts always sum to ${formatINR(split.totalMonthlySalary)}/mo.`}
        </p>
      )}
    </div>
  );
}

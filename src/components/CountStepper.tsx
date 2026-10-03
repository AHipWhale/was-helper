import { nl } from '../i18n/nl';

interface Props {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
}

// A small − n + control for counts, with large tap targets.
export function CountStepper({ value, min, max, onChange, label }: Props) {
  const button =
    'flex size-11 items-center justify-center rounded-full border border-slate-300 bg-white text-xl font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={nl.groups.decrease} className={button}>
        −
      </button>
      <span aria-live="polite" className="min-w-8 text-center text-lg font-semibold tabular-nums">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={nl.groups.increase} className={button}>
        +
      </button>
    </div>
  );
}

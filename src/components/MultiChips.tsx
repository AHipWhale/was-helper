import type { ReactNode } from 'react';

interface Props<T> {
  options: readonly { value: T; label: ReactNode }[];
  values: readonly T[];
  onChange: (values: T[]) => void;
  label?: string;
}

// Multi-select row of large tap targets. Selected values keep option order.
export function MultiChips<T>({ options, values, onChange, label }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option, index) => {
        const selected = values.includes(option.value);
        return (
          <button
            key={index}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              onChange(
                options
                  .map((o) => o.value)
                  .filter((v) => (v === option.value ? !selected : values.includes(v))),
              )
            }
            className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
              selected
                ? 'border-sky-700 bg-sky-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 active:bg-slate-100'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

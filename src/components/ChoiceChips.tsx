import type { ReactNode } from 'react';

export interface Choice<T> {
  value: T;
  label: ReactNode;
}

interface Props<T> {
  options: readonly Choice<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  // Allows tapping the selected chip again to deselect it.
  onClear?: () => void;
  label?: string;
}

// Single-select row of large tap targets, meant for one-handed use.
export function ChoiceChips<T>({ options, value, onChange, onClear, label }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => (selected && onClear ? onClear() : onChange(option.value))}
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

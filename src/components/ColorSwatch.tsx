import type { ColorGroup } from '../types';

const swatchClasses: Record<ColorGroup, string> = {
  white: 'bg-white border-slate-300',
  light: 'bg-sky-200 border-sky-300',
  dark: 'bg-slate-800 border-slate-800',
  red: 'bg-red-500 border-red-500',
};

export function ColorSwatch({ colorGroup }: { colorGroup: ColorGroup }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-3.5 shrink-0 rounded-full border ${swatchClasses[colorGroup]}`}
    />
  );
}

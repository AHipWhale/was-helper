// Inline icons, sized and colored by the caller through className.

interface IconProps {
  className?: string;
}

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function ClosetIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M9 3 7.5 5.5 3 7l2 5 2-.7V21h10v-9.7l2 .7 2-5-4.5-1.5L15 3c-.5 1-1.7 2-3 2S9.5 4 9 3Z" />
    </svg>
  );
}

export function BasketIcon({ className, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} fill={filled ? 'currentColor' : 'none'} d="M4 9h16l-1.6 10.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8L4 9Z" />
      <path {...stroke} d="M8 9 10.5 3.5M16 9l-2.5-5.5" />
    </svg>
  );
}

export function BedIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6" />
      <circle {...stroke} cx="7" cy="11" r="2" />
    </svg>
  );
}

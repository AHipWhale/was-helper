import { usePhotoUrl } from '../hooks/usePhotoUrl';

interface Props {
  photo: ArrayBuffer | undefined;
  className?: string;
}

export function Thumbnail({ photo, className = '' }: Props) {
  const url = usePhotoUrl(photo);
  return (
    <div className={`overflow-hidden rounded-lg bg-slate-200 ${className}`}>
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <svg viewBox="0 0 24 24" className="size-full p-[22%] text-slate-400" aria-hidden>
          <path
            fill="currentColor"
            d="M9 3 7.5 5.5 3 7l2 5 2-.7V21h10v-9.7l2 .7 2-5-4.5-1.5L15 3c-.5 1-1.7 2-3 2S9.5 4 9 3Z"
          />
        </svg>
      )}
    </div>
  );
}

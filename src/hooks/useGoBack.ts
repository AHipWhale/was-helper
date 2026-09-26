import { useNavigate } from 'react-router';

// Goes back in history when there is an in-app page to return to (which keeps
// the closet filters), and to the closet otherwise.
export function useGoBack(): () => void {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/', { replace: true });
  };
}

import { useEffect, useEffectEvent } from 'react';

/**
 * Calls onPopState with the current URL search params when the user navigates
 * the browser history (back / forward).
 *
 * Use it to sync search state from the URL. The handler must only update state:
 * calling history.pushState() from it would wipe the forward history.
 */
const usePopState = (onPopState: (params: URLSearchParams) => void) => {
  const handlePopState = useEffectEvent(() => {
    onPopState(new URLSearchParams(window.location.search));
  });

  useEffect(() => {
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
};

export default usePopState;

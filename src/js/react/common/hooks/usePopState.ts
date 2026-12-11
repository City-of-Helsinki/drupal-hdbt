import { useEffect, useEffectEvent } from 'react';

/**
 * Handle browser 'back' navigation.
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

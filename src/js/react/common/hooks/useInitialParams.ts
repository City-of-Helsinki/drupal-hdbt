import { useState } from 'react';

type ParamValue = string | number | boolean;

const coerce = (value: string, type: string): ParamValue => {
  switch (type) {
    case 'boolean':
      return Boolean(value);
    case 'number':
      return Number(value);
    default:
      return value.toString();
  }
};

const readInitialParams = <T extends object>(defaults: T): T | null => {
  const params = { ...defaults } as Record<string, unknown>;
  let hits = 0;

  new URLSearchParams(window.location.search).forEach((value, key) => {
    if (value && key in params) {
      hits += 1;
      params[key] = coerce(value, typeof params[key]);
    }
  });

  return hits ? (params as T) : null;
};

/**
 * Read the given params from the page URL once, on mount.
 *
 * The result is stable for the lifetime of the component, so it is safe to use
 * as an effect dependency.
 */
const useInitialParams = <T extends object>(defaults: T) => {
  const [initialParams] = useState(() => readInitialParams(defaults));

  return initialParams;
};

export default useInitialParams;

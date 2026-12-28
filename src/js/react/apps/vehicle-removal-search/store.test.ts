import type { Option } from 'hds-react';
import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { streetsAtom, submittedStateAtom, syncFromUrlAtom, triggerFocusAtom } from './store';

const street = { value: 'Aleksanterinkatu', label: 'Aleksanterinkatu' } as Option;

const option = (value: string) => expect.objectContaining({ value, label: value, selected: true });

describe('vehicle removal search url state', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pushState = vi.spyOn(window.history, 'pushState');
  });

  afterEach(() => {
    pushState.mockRestore();
    window.history.replaceState({}, '', '/');
  });

  test('changing a filter pushes the state to history', () => {
    const store = createStore();
    store.set(streetsAtom, [street]);

    expect(pushState).toHaveBeenCalledTimes(1);
    expect(new URLSearchParams(window.location.search).getAll('streets')).toEqual(['Aleksanterinkatu']);
  });

  test('syncFromUrlAtom restores state without pushing to history', () => {
    const store = createStore();
    store.set(streetsAtom, [street]);
    pushState.mockClear();

    store.set(syncFromUrlAtom, new URLSearchParams('postal_codes=00100&parking_zones=A&page=3'));

    expect(pushState).not.toHaveBeenCalled();
    expect(store.get(submittedStateAtom)).toEqual({
      streets: [],
      postalCodes: [option('00100')],
      parkingZones: [option('A')],
      page: 3,
    });
    expect(store.get(triggerFocusAtom)).toBe(true);
  });

  test('syncFromUrlAtom clears state when navigating back to an empty url', () => {
    const store = createStore();
    store.set(streetsAtom, [street]);

    store.set(syncFromUrlAtom, new URLSearchParams(''));

    expect(store.get(submittedStateAtom)).toEqual({ streets: [], postalCodes: [], parkingZones: [], page: 1 });
  });
});

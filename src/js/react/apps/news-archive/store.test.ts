import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { paramsFromSearch, stagedParamsAtom, syncFromUrlAtom, urlAtom, urlUpdateAtom } from './store';

// Hoisted above the imports: the store reads the settings when it loads.
const newsSettings = vi.hoisted(() => {
  const settings: { default_query?: string } = {};
  (globalThis as unknown as { drupalSettings: Record<string, unknown> }).drupalSettings.helfi_news_archive = settings;
  return settings;
});

describe('news archive url state', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pushState = vi.spyOn(window.history, 'pushState');
  });

  afterEach(() => {
    pushState.mockRestore();
    delete newsSettings.default_query;
    window.history.replaceState({}, '', '/');
  });

  test('syncFromUrlAtom restores url and staged state without pushing to history', () => {
    const store = createStore();
    store.set(urlUpdateAtom, { keyword: 'first', topic: [1] });
    pushState.mockClear();

    store.set(syncFromUrlAtom, new URLSearchParams('keyword=second&topic[0]=2&topic[1]=3&page=2'));

    expect(pushState).not.toHaveBeenCalled();
    const expected = { keyword: 'second', topic: [2, 3], neighbourhoods: [], groups: [], page: 2 };
    expect(store.get(urlAtom)).toEqual(expected);
    expect(store.get(stagedParamsAtom)).toEqual(expected);
  });

  test('syncFromUrlAtom clears state when navigating back to an empty url', () => {
    const store = createStore();
    store.set(urlUpdateAtom, { keyword: 'first' });

    store.set(syncFromUrlAtom, new URLSearchParams(''));

    expect(store.get(urlAtom)).toEqual({ groups: [], neighbourhoods: [], topic: [] });
  });

  test('falls back to the default query for history entries without news params', () => {
    newsSettings.default_query = 'neighbourhoods[0]=5';

    expect(paramsFromSearch('home_address=Mannerheimintie')).toEqual({
      groups: [],
      neighbourhoods: [5],
      topic: [],
    });
    expect(paramsFromSearch('page=2').page).toBe(2);
    expect(paramsFromSearch('page=2', true).neighbourhoods).toEqual([5]);
  });
});

import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { syncFromUrlAtom, urlAtom, urlUpdateAtom } from './store';

describe('district and project search url state', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pushState = vi.spyOn(window.history, 'pushState');
  });

  afterEach(() => {
    pushState.mockRestore();
    window.history.replaceState({}, '', '/');
  });

  test('urlUpdateAtom pushes the new params to history', () => {
    const store = createStore();
    store.set(urlUpdateAtom, { title: 'Pasila', districts: ['a', 'b'] });

    expect(pushState).toHaveBeenCalledTimes(1);
    const params = new URLSearchParams(window.location.search);
    expect(params.get('title')).toBe('Pasila');
    expect(params.getAll('districts')).toEqual(['a', 'b']);
  });

  test('syncFromUrlAtom restores state from the url without pushing to history', () => {
    const store = createStore();
    store.set(urlUpdateAtom, { title: 'Pasila', districts: ['a'] });
    pushState.mockClear();

    store.set(syncFromUrlAtom, new URLSearchParams('districts=b&districts=c&page=2'));

    expect(pushState).not.toHaveBeenCalled();
    expect(store.get(urlAtom)).toEqual({ districts: ['b', 'c'], page: ['2'] });
  });

  test('syncFromUrlAtom clears state when navigating back to an empty url', () => {
    const store = createStore();
    store.set(urlUpdateAtom, { title: 'Pasila' });

    store.set(syncFromUrlAtom, new URLSearchParams(''));

    expect(store.get(urlAtom)).toEqual({});
  });
});

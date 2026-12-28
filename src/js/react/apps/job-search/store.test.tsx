import { createStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import SearchComponents from './enum/SearchComponents';
import {
  configurationsAtom,
  deferFocusAtom,
  keywordResetCountAtom,
  searchStateAtom,
  setFilterValueAtom,
  setPageAtom,
  setStateValueAtom,
  submitStateAtom,
  submittedStateAtom,
  syncFromUrlAtom,
  taskAreasAtom,
} from './store';

const taskArea = [{ label: 'Health care (5)', simpleLabel: 'Health care', value: '01' }];

describe('submitStateAtom', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pushState = vi.spyOn(window.history, 'pushState').mockImplementation(() => {});
  });

  test('passes new reference on resubmit so useSearchFocusManagement detects it', () => {
    const store = createStore();
    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'nurse' });
    store.set(submitStateAtom);
    const first = store.get(submittedStateAtom);

    store.set(submitStateAtom);
    const second = store.get(submittedStateAtom);

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });

  test('does not push a duplicate history entry for an unchanged resubmit', () => {
    const store = createStore();
    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'nurse' });
    store.set(submitStateAtom);
    expect(pushState).toHaveBeenCalledTimes(1);

    store.set(submitStateAtom);
    expect(pushState).toHaveBeenCalledTimes(1);

    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'doctor' });
    store.set(submitStateAtom);
    expect(pushState).toHaveBeenCalledTimes(2);
  });

  test('keeps the submitted keyword when only the page changes', () => {
    const store = createStore();
    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'nurse' });
    store.set(submitStateAtom);

    store.set(setPageAtom, '3');

    const submitted = store.get(submittedStateAtom);
    expect(submitted[SearchComponents.PAGE]).toBe('3');
    expect(submitted[SearchComponents.KEYWORD]).toBe('nurse');
    expect(store.get(searchStateAtom)[SearchComponents.PAGE]).toBe('3');
  });

  test('moves focus to the results when the form is submitted by hand', () => {
    const store = createStore();
    store.set(submitStateAtom);

    expect(store.get(deferFocusAtom)).toBe(false);
  });
});

describe('setFilterValueAtom', () => {
  const settings = { path: { currentLanguage: 'en' }, helfi_react_search: { elastic_proxy_url: '' } };

  beforeEach(() => {
    vi.spyOn(window.history, 'pushState').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.stubGlobal('drupalSettings', settings);
  });

  test('searches right away when a filter changes', () => {
    const store = createStore();
    store.set(setFilterValueAtom, { key: SearchComponents.TASK_AREAS, value: taskArea });

    expect(store.get(submittedStateAtom)[SearchComponents.TASK_AREAS]).toEqual(taskArea);
    expect(store.get(deferFocusAtom)).toBe(true);
  });

  test('returns to the first page when a filter changes', () => {
    const store = createStore();
    store.set(setPageAtom, '3');
    store.set(setFilterValueAtom, { key: SearchComponents.TASK_AREAS, value: taskArea });

    expect(store.get(submittedStateAtom)[SearchComponents.PAGE]).toBe('1');
  });
});

describe('syncFromUrlAtom', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pushState = vi.spyOn(window.history, 'pushState').mockImplementation(() => {});
  });

  afterEach(() => {
    pushState.mockRestore();
  });

  const loadedStore = () => {
    const store = createStore();
    // biome-ignore lint/suspicious/noExplicitAny: only presence of the configurations matters here.
    store.set(configurationsAtom, {} as any);
    store.set(taskAreasAtom, taskArea);
    return store;
  };

  test('restores staged and submitted state without pushing to history', () => {
    const store = loadedStore();
    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'nurse' });
    store.set(submitStateAtom);
    pushState.mockClear();
    const resetCount = store.get(keywordResetCountAtom);

    store.set(syncFromUrlAtom, new URLSearchParams('keyword=teacher&task_areas=01&continuous=true&page=2'));

    expect(pushState).not.toHaveBeenCalled();
    const submitted = store.get(submittedStateAtom);
    expect(submitted[SearchComponents.KEYWORD]).toBe('teacher');
    expect(submitted[SearchComponents.TASK_AREAS]).toEqual(taskArea);
    expect(submitted[SearchComponents.CONTINUOUS]).toBe(true);
    expect(submitted[SearchComponents.PAGE]).toBe('2');
    expect(store.get(searchStateAtom)).toEqual(submitted);
    expect(store.get(keywordResetCountAtom)).toBe(resetCount + 1);
    expect(store.get(deferFocusAtom)).toBe(true);
  });

  test('clears state when navigating back to an empty url', () => {
    const store = loadedStore();
    store.set(setStateValueAtom, { key: SearchComponents.KEYWORD, value: 'nurse' });
    store.set(submitStateAtom);

    store.set(syncFromUrlAtom, new URLSearchParams(''));

    expect(store.get(submittedStateAtom)[SearchComponents.KEYWORD]).toBe('');
    expect(store.get(searchStateAtom)[SearchComponents.KEYWORD]).toBe('');
  });

  test('does nothing before the filter options have loaded', () => {
    const store = createStore();
    const before = store.get(submittedStateAtom);

    store.set(syncFromUrlAtom, new URLSearchParams('keyword=teacher'));

    expect(store.get(submittedStateAtom)).toBe(before);
  });
});

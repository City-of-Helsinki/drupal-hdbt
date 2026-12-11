import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { optionDefaults } from './enum/OptionDefaults';
import { readEventListConfig } from './helpers/ReadEventListConfig';
import { targetGroupsToParams } from './helpers/TargetGroupsToParams';
import {
  initializeStateAtom,
  keywordAtom,
  syncFromUrlAtom as syncCrossStudiesFromUrlAtom,
  teachingModeAtom,
  visibleParams,
} from './modules/cross-institution-studies/store';
import {
  addressAtom,
  addressInitializationRunAtom,
  clearSignalAtom,
  createEventsStore,
  paramsAtom,
  resetFormAtom,
  settingsAtom,
  submittedParamsAtom,
  syncFromUrlAtom,
  topicSelectionAtom,
  updateParamsAtom,
  updateUrlAtom,
} from './store';

vi.mock('@/react/common/helpers/ServiceMap', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/react/common/helpers/ServiceMap')>()),
  getAddressCoordinates: vi.fn(async (address?: string | null) => (address ? [60.17, 24.94, address] : null)),
}));

const API = 'https://api.hel.fi/linkedevents/v1/event/';

const settingsFor = (count: string, eventType: string) => ({
  all_events_link: null,
  event_list_layout: 'default' as const,
  event_list_type: 'events' as const,
  events_api_url: `${API}?event_type=${eventType}&page=1`,
  events_public_url: 'https://tapahtumat.hel.fi',
  field_event_count: count,
  field_event_list_title: `List ${count}`,
  field_event_location: false,
  field_event_time: false,
  field_filter_keywords: [],
  field_free_events: false,
  field_language: false,
  field_remote_events: false,
  field_search_term: false,
  hideHeading: false,
  hidePagination: false,
  hobbies_public_url: 'https://harrastukset.hel.fi',
  places: {},
  removeBloatingEvents: false,
  use_fixtures: false as const,
  useCrossInstitutionalStudiesForm: false,
  useFullLocationFilter: false,
  useFullTopicsFilter: false,
  useLocationSearch: false,
  useTargetGroupFilter: false,
});

const rootFor = (paragraphId: string) => {
  const element = document.createElement('div');
  element.dataset.paragraphId = paragraphId;
  return element;
};

const storeFor = (paragraphId: string, index: number, search = '') => {
  const config = readEventListConfig(rootFor(paragraphId), { index, search });
  if (!config) {
    throw new Error(`no config for ${paragraphId}`);
  }
  return createEventsStore(config);
};

beforeEach(() => {
  drupalSettings.helfi_events.data = {
    '1375': settingsFor('3', 'General'),
    '1402': settingsFor('5', 'Course'),
  };
});

afterEach(() => vi.restoreAllMocks());

describe('event list store', () => {
  it('gives each embed its own settings', () => {
    const a = storeFor('1375', 0);
    const b = storeFor('1402', 1);

    expect(a.get(settingsAtom).eventCount).toBe(3);
    expect(b.get(settingsAtom).eventCount).toBe(5);
  });

  it('keeps one embed`s params out of the other', () => {
    const a = storeFor('1375', 0);
    const b = storeFor('1402', 1);

    a.set(paramsAtom, new URLSearchParams({ full_text: 'museo' }));

    expect(a.get(paramsAtom).get('full_text')).toBe('museo');
    expect(b.get(paramsAtom).get('full_text')).toBeNull();
    expect(b.get(paramsAtom).get('event_type')).toBe('Course');
  });

  it('seeds submitted params from the embed`s own api url', () => {
    const a = storeFor('1375', 0);
    const b = storeFor('1402', 1);

    expect(a.get(submittedParamsAtom).get('event_type')).toBe('General');
    expect(b.get(submittedParamsAtom).get('event_type')).toBe('Course');
  });

  it('falls back to the editor`s venues when the venue filter is emptied', () => {
    drupalSettings.helfi_events.data['1375'].events_api_url = `${API}?event_type=General&location=tprek:1,tprek:2`;
    const a = storeFor('1375', 0);

    a.set(updateParamsAtom, { location: 'tprek:1' });
    expect(a.get(paramsAtom).get('location')).toBe('tprek:1');

    a.set(updateParamsAtom, { location: '' });
    expect(a.get(paramsAtom).get('location')).toBe('tprek:1,tprek:2');
  });

  it('drops an emptied filter the editor did not constrain', () => {
    const a = storeFor('1375', 0);

    a.set(updateParamsAtom, { location: 'tprek:1' });
    a.set(updateParamsAtom, { location: '' });

    expect(a.get(paramsAtom).has('location')).toBe(false);
  });

  it('drops the bloating exclusions only while an age group is selected', () => {
    drupalSettings.helfi_events.data['1375'].removeBloatingEvents = true;
    const a = storeFor('1375', 0);
    const defaults = a.get(paramsAtom).get('keyword!');

    a.set(updateParamsAtom, targetGroupsToParams([{ value: 'Children', label: 'Children' }]));
    expect(a.get(paramsAtom).get('keyword_OR')).toBe('yso:p4354,yso:p13050');
    expect(a.get(paramsAtom).has('keyword!')).toBe(false);

    a.set(updateParamsAtom, targetGroupsToParams([]));
    expect(a.get(paramsAtom).get('keyword!')).toBe(defaults);
  });

  it('resets only the embed the form belongs to', () => {
    const a = storeFor('1375', 0);
    const b = storeFor('1402', 1);
    const topic = [{ value: 'yso:p1235', label: 'Elokuvat' }];

    a.set(topicSelectionAtom, topic);
    b.set(topicSelectionAtom, topic);
    a.set(resetFormAtom);

    expect(a.get(topicSelectionAtom)).toEqual([]);
    expect(b.get(topicSelectionAtom)).toEqual(topic);
    expect(a.get(clearSignalAtom)).toBe(1);
    expect(b.get(clearSignalAtom)).toBe(0);
  });

  describe('home address', () => {
    it('is read from the query string by the embed that owns it', () => {
      expect(storeFor('1375', 0, '?home_address=Kotikatu 1').get(addressAtom)).toBe('Kotikatu 1');
    });

    it('is left to that embed alone, so the others do not geocode the same address', () => {
      expect(storeFor('1402', 1, '?home_address=Kotikatu 1').get(addressAtom)).toBeNull();
    });
  });

  describe('url writing', () => {
    beforeEach(() => {
      window.history.pushState({}, '', '/');
    });

    it('is written by the embed that owns the query string', async () => {
      const store = storeFor('1375', 0);
      store.set(paramsAtom, new URLSearchParams({ full_text: 'museo' }));

      await store.set(updateUrlAtom, ['full_text']);

      expect(new URLSearchParams(window.location.search).get('full_text')).toBe('museo');
    });

    it('is left untouched by an embed that does not own it', async () => {
      const b = storeFor('1402', 1);
      b.set(paramsAtom, new URLSearchParams({ full_text: 'museo' }));

      await b.set(updateUrlAtom, ['full_text']);

      expect(window.location.search).toBe('');
    });

    it('does not touch the url when no visible params are given', async () => {
      const store = storeFor('1375', 0);
      store.set(paramsAtom, new URLSearchParams({ full_text: 'museo' }));

      await store.set(updateUrlAtom);

      expect(window.location.search).toBe('');
    });
  });

  describe('history navigation', () => {
    let pushState: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      window.history.replaceState({}, '', '/');
      pushState = vi.spyOn(window.history, 'pushState');
    });

    const crossStudiesStore = (index = 0) => {
      drupalSettings.helfi_events.data['1375'].useCrossInstitutionalStudiesForm = true;
      const store = storeFor('1375', index);
      store.set(initializeStateAtom, new Map());
      return store;
    };

    const search = async (store: ReturnType<typeof storeFor>, keyword: string) => {
      store.set(keywordAtom, keyword);
      store.set(updateParamsAtom, { combined_text: keyword });
      await store.set(updateUrlAtom, visibleParams);
    };

    it('restores the cross-institutional studies search from the url without writing history', async () => {
      const store = crossStudiesStore();
      await search(store, 'kemia');
      await search(store, 'fysiikka');
      store.set(teachingModeAtom, [{ ...optionDefaults, label: 'Remote', value: 'yso:p26626' }]);
      pushState.mockClear();

      store.set(syncCrossStudiesFromUrlAtom, new URLSearchParams('combined_text=kemia'));

      expect(pushState).not.toHaveBeenCalled();
      expect(store.get(keywordAtom)).toBe('kemia');
      expect(store.get(teachingModeAtom)).toEqual([]);
      expect(store.get(submittedParamsAtom).get('combined_text')).toBe('kemia');
      // The paragraph's own params are kept.
      expect(store.get(submittedParamsAtom).get('event_type')).toBe('General');
    });

    it('clears the cross-institutional studies search when navigating back to an empty url', async () => {
      const store = crossStudiesStore();
      await search(store, 'kemia');

      store.set(syncCrossStudiesFromUrlAtom, new URLSearchParams(''));

      expect(store.get(keywordAtom)).toBe('');
      expect(store.get(submittedParamsAtom).has('combined_text')).toBe(false);
      expect(store.get(paramsAtom).has('combined_text')).toBe(false);
    });

    it('ignores popstate events that leave the query string alone, such as hash links', async () => {
      const store = crossStudiesStore();
      await search(store, 'kemia');
      // Staged, not yet submitted.
      store.set(keywordAtom, 'fysiikka');

      store.set(syncCrossStudiesFromUrlAtom, new URLSearchParams(window.location.search));

      expect(store.get(keywordAtom)).toBe('fysiikka');
    });

    it('is ignored by an embed that does not own the url', () => {
      const store = crossStudiesStore(1);

      store.set(syncCrossStudiesFromUrlAtom, new URLSearchParams('combined_text=kemia'));

      expect(store.get(keywordAtom)).toBe('');
    });

    it('restores the home address handed over in the url without writing history', async () => {
      window.history.replaceState({}, '', '/?home_address=Kotikatu 1');
      const store = storeFor('1375', 0, '?home_address=Kotikatu 1');
      // As on page load: the handed over address has been searched.
      store.set(addressInitializationRunAtom, true);
      // Searching another address removes the param from the url.
      store.set(addressAtom, 'Toinen katu 2');
      await store.set(updateUrlAtom);
      expect(window.location.search).toBe('');
      pushState.mockClear();

      await store.set(syncFromUrlAtom, new URLSearchParams('home_address=Kotikatu 1'));

      expect(pushState).not.toHaveBeenCalled();
      expect(store.get(addressAtom)).toBe('Kotikatu 1');
      expect(store.get(submittedParamsAtom).get('dwithin_origin')).toBe('60.17,24.94');
    });
  });

  describe('missing configuration', () => {
    it('skips an embed whose settings are absent instead of breaking the page', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      expect(readEventListConfig(rootFor('9999'), { index: 0, search: '' })).toBeNull();
      expect(warn).toHaveBeenCalled();
    });

    it('skips an element with no paragraph id', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const element = document.createElement('div');

      expect(readEventListConfig(element, { index: 0, search: '' })).toBeNull();
      expect(warn).toHaveBeenCalled();
    });
  });
});

import type { estypes } from '@elastic/elasticsearch';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Option } from 'hds-react';
import { createStore, Provider } from 'jotai';
import { SWRConfig } from 'swr';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { submittedStateAtom } from '../store';
import type VehicleRemoval from '../types/VehicleRemoval';
import ResultsList from './ResultsList';

const hit = (index: number): estypes.SearchHit<VehicleRemoval> => ({
  _index: 'mobilenote_data',
  _id: `id-${index}`,
  _source: {
    id: `id-${index}`,
    address: `Street ${index}`,
    address_info: '',
    street_names: [`Street ${index}`],
    postal_codes: ['00100'],
    parking_zone_names: ['Taka-Töölö/Meilahti'],
    reason: '',
    sign_type: '',
    notes: '',
    phone: '',
    additional_text: '',
    time_range: '8-16',
    valid_from: 0,
    valid_to: 0,
    map_url: '',
  },
});

const response = (total: number): estypes.SearchResponse<VehicleRemoval> => ({
  took: 1,
  timed_out: false,
  _shards: { total: 1, successful: 1, failed: 0 },
  hits: {
    total: { value: total, relation: 'eq' },
    hits: Array.from({ length: total }, (_, i) => hit(i)),
  },
});

const baseProps = { error: '', isLoading: false, isValidating: false };

const heading = (container: HTMLElement) => container.querySelector('.hdbt-search--react__results--title');

describe('ResultsList', () => {
  test('focuses the results heading on resubmit after the empty state has been rendered', () => {
    const store = createStore();
    const ui = (data: estypes.SearchResponse<VehicleRemoval>) => (
      <Provider store={store}>
        <ResultsList {...baseProps} data={data} />
      </Provider>
    );

    const { container, rerender } = render(ui(response(3)));

    rerender(ui(response(0)));
    rerender(ui(response(3)));

    (document.activeElement as HTMLElement)?.blur();

    act(() => store.set(submittedStateAtom, { page: 1 }));
    rerender(ui(response(3)));

    expect(document.activeElement).toBe(heading(container));
  });

  test('hides the pager in map view', () => {
    // Keep the map from fetching.
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(() => new Promise<Response>(() => {}));

    const store = createStore();
    // More results than fit on one page, so the pager is shown.
    render(
      <Provider store={store}>
        <ResultsList {...baseProps} data={response(31)} />
      </Provider>,
    );

    const pager = () => screen.queryByRole('navigation', { name: 'Pagination' });
    expect(pager()).not.toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'View in a map' }));
    expect(pager()).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'View as a list' }));
    expect(pager()).not.toBeNull();

    globalThis.fetch = originalFetch;
  });

  test('keeps the search monitor available when the search fails', () => {
    const settings = drupalSettings;
    vi.stubGlobal('drupalSettings', {
      ...settings,
      hakuvahti: { apiUrl: '/hakuvahti/subscribe', langcode: 'en', texts: {} },
    });

    try {
      const { container } = render(
        <Provider store={createStore()}>
          <ResultsList {...baseProps} data={undefined} error={new Error('Proxy failed')} />
        </Provider>,
      );

      expect(screen.getByText('An error occurred while loading the content')).toBeTruthy();
      expect(container.querySelector('.hdbt-search__search-monitor__button')).not.toBeNull();

      // The subscribe buttons outside the app open the dialog with an event.
      act(() => {
        window.dispatchEvent(new CustomEvent('hdbt:search-monitor:open'));
      });
      expect(screen.getByRole('dialog')).toBeTruthy();
    } finally {
      vi.stubGlobal('drupalSettings', settings);
    }
  });

  describe('past removals', () => {
    const originalFetch = globalThis.fetch;
    const pastLabel = 'There have been vehicle removal requests in the area that match your search';

    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    const mockFetch = (total: number) => {
      const past = response(Math.min(total, 2));
      past.hits.total = { value: total, relation: 'eq' };
      // The index returns the address as an array.
      for (const pastHit of past.hits.hits) {
        Object.assign(pastHit._source ?? {}, { address: [pastHit._source?.address] });
      }
      const fetchMock = vi.fn(() => Promise.resolve(new Response(JSON.stringify(past))));
      globalThis.fetch = fetchMock;
      return fetchMock;
    };

    const renderEmpty = (streets: Option[]) => {
      const store = createStore();
      store.set(submittedStateAtom, { streets, postalCodes: [], parkingZones: [], page: 1 });

      return render(
        // A fresh cache for each test.
        <SWRConfig value={{ provider: () => new Map() }}>
          <Provider store={store}>
            <ResultsList {...baseProps} data={response(0)} />
          </Provider>
        </SWRConfig>,
      );
    };

    const street = { value: 'Street 0', label: 'Street 0' } as Option;

    test('lists past removals when the search has no results', async () => {
      mockFetch(12);
      renderEmpty([street]);

      expect(await screen.findByText(pastLabel)).not.toBeNull();
      expect(
        screen.getByText(
          /During the past year, 12 vehicle removal requests matching your search criteria have been in effect\./,
        ),
      ).not.toBeNull();
      expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Street 0', 'Street 1']);
      expect(screen.getByText(/The list contains the five most recent removal requests\./)).not.toBeNull();
    });

    test('does not tell that the list is limited when it shows all past removals', async () => {
      mockFetch(2);
      renderEmpty([street]);

      expect(await screen.findByText(pastLabel)).not.toBeNull();
      expect(screen.queryByText(/The list contains the five most recent/)).toBeNull();
    });

    test('shows nothing when there are no past removals', async () => {
      const fetchMock = mockFetch(0);
      renderEmpty([street]);

      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
      // Let the response render.
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(screen.queryByText(pastLabel)).toBeNull();
    });

    test('does not fetch past removals without filters', () => {
      const fetchMock = mockFetch(12);
      renderEmpty([]);

      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.queryByText(pastLabel)).toBeNull();
    });
  });
});

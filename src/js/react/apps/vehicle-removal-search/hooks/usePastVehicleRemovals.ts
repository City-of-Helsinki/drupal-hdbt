import type { estypes } from '@elastic/elasticsearch';
import { useAtomValue } from 'jotai';
import { useMemo } from 'react';
import useSWR from 'swr';
import { pastResultsSize } from '@/react/common/constants/pastResultsSize';
import getElasticUrl from '@/react/common/helpers/ElasticUrl';
import { getFetcher } from '../helpers/Fetcher';
import { ACTIVE_LIMIT, getFilteredQuery } from '../helpers/SearchFilters';
import { type SearchState, submittedStateAtom } from '../store';
import type VehicleRemoval from '../types/VehicleRemoval';
import { first } from './useMapResults';

type PastVehicleRemoval = Pick<VehicleRemoval, 'address'>;

export type PastVehicleRemovals = {
  // All past removals that match the search.
  total: number;
  // The latest past removals.
  items: { id: string; address: string }[];
};

/**
 * Gets the query for removals that have ended, with the same filters as the search.
 */
export const getPastVehicleRemovalsQuery = (submittedState: SearchState): string =>
  JSON.stringify({
    size: pastResultsSize.vehicleRemovals,
    _source: ['address'],
    track_total_hits: true,
    query: getFilteredQuery(submittedState, { lt: ACTIVE_LIMIT }),
    sort: [{ valid_to: 'desc' }],
  });

/**
 * Fetches the removals that have ended and match the search.
 *
 * @param enabled - Whether to fetch, so that they are only fetched when the search has no results.
 */
const usePastVehicleRemovals = (enabled: boolean): PastVehicleRemovals => {
  const url = getElasticUrl();
  const submittedState = useAtomValue(submittedStateAtom);
  const query = getPastVehicleRemovalsQuery(submittedState);
  const fetcher = useMemo(() => getFetcher<estypes.SearchResponse<PastVehicleRemoval>>(url), [url]);

  const { data } = useSWR(enabled ? query : null, fetcher, { revalidateOnFocus: false });

  return useMemo(() => {
    const hits = data?.hits;
    const total = typeof hits?.total === 'number' ? hits.total : (hits?.total?.value ?? 0);
    const items = (hits?.hits ?? []).flatMap((hit) => {
      const address = String(first(hit._source?.address) ?? '').trim();
      return address ? [{ id: hit._id ?? address, address }] : [];
    });

    return { total, items };
  }, [data]);
};

export default usePastVehicleRemovals;

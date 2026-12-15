import type { estypes } from '@elastic/elasticsearch';
import { useAtomValue } from 'jotai';
import { useMemo } from 'react';
import useSWR from 'swr';
import SearchStatus from '@/react/common/SearchStatus';
import ResultsList from '../components/ResultsList';
import { getFetcher } from '../helpers/Fetcher';
import { getStatusText } from '../helpers/ResultText';
import useVehicleRemovalQuery from '../hooks/useVehicleRemovalQuery';
import { triggerFocusAtom } from '../store';
import type VehicleRemoval from '../types/VehicleRemoval';

const ResultsContainer = () => {
  const url = drupalSettings?.helfi_react_search?.elastic_proxy_url;
  const query = useVehicleRemovalQuery();

  const fetcher = useMemo(() => getFetcher<estypes.SearchResponse<VehicleRemoval>>(url), [url]);

  const { data, error, isLoading, isValidating } = useSWR(query, fetcher, { revalidateOnFocus: false });

  const focusDeferred = useAtomValue(triggerFocusAtom);
  const hitsTotal = data?.hits?.total;
  const total = typeof hitsTotal === 'number' ? hitsTotal : (hitsTotal?.value ?? 0);

  return (
    <>
      <SearchStatus announce={focusDeferred} isValidating={isValidating} text={getStatusText(total, error)} />
      <ResultsList {...{ data, error, isLoading, isValidating }} />
    </>
  );
};

export default ResultsContainer;

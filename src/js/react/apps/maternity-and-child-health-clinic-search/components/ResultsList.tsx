import { useAtomValue } from 'jotai';
import { type SyntheticEvent, useState } from 'react';
import { addressSearchNoResultsText } from '@/react/common/constants/defaultAddressSearchTexts';
import { GhostList } from '@/react/common/GhostList';
import useSearchFocusManagement from '@/react/common/hooks/useSearchFocusManagement';
import LoadingOverlay from '@/react/common/LoadingOverlay';
import Pagination from '@/react/common/Pagination';
import ResultsEmpty from '@/react/common/ResultsEmpty';
import ResultsError from '@/react/common/ResultsError';
import ResultsHeader from '@/react/common/ResultsHeader';
import ResultsMap from '@/react/common/ResultsMap';
import TabList from '@/react/common/TabList';
import type { AggregationItem } from '@/types/Aggregation';
import type Result from '@/types/Result';
import AppSettings from '../enum/AppSettings';
import { paramsAtom } from '../store';
import type { MaternityAndChildHealthClinic } from '../types/MaternityAndChildHealthClinic';
import ResultCard from './ResultCard';

type ResultsData = {
  addressError?: boolean;
  addressName?: string;
  aggregations?: { ids?: { buckets: AggregationItem[] } };
  hits?: { hits: Result<MaternityAndChildHealthClinic>[]; total: { value: number } };
};

type ResultsListProps = {
  data?: ResultsData | null;
  error: string | Error;
  isLoading: boolean;
  isValidating: boolean;
  page?: number;
  queryString: string;
  updatePage: (page: number) => void;
};

const ResultsList = ({ data, error, isLoading, isValidating, page, queryString, updatePage }: ResultsListProps) => {
  const [useMap, setUseMap] = useState<boolean>(false);
  const { size } = AppSettings;
  const params = useAtomValue(paramsAtom);
  const { sv_only, home_address } = params;
  const { scrollTarget, loadingHeaderRef, resultsListRef, onPageChange, isSearching } = useSearchFocusManagement(
    isLoading || isValidating,
    queryString,
    data,
    error,
    params,
  );

  if (isSearching) {
    return (
      // Different keys force React to fully replace the DOM between ghost and results
      // instead of patching in place, which prevents a removeChild crash in React version 17.
      <div key='ghost' className='react-search__results'>
        <ResultsHeader
          resultText={Drupal.t('Searching for results...', {}, { context: 'React search: Fetching results title' })}
          ref={loadingHeaderRef}
        />
        {useMap ? <LoadingOverlay /> : <GhostList count={size} />}
      </div>
    );
  }

  if (error) {
    return <ResultsError error={error} ref={scrollTarget} />;
  }

  if (!data?.hits?.hits.length) {
    return <ResultsEmpty bodyText={addressSearchNoResultsText} ref={scrollTarget} />;
  }

  const results = data.hits.hits;
  const total = home_address && sv_only ? data.hits.hits.length : data.hits.total.value;
  const pages = Math.floor(total / size);
  const addLastPage = total > size && total % size;
  const showPagination = !useMap && (pages > 1 || addLastPage);
  const sv_id = results?.[0]?._source?.id?.[0];
  const mapIds =
    home_address && sv_only && sv_id
      ? data?.aggregations?.ids?.buckets?.filter((item) => item.key === sv_id)
      : data?.aggregations?.ids?.buckets;

  return (
    <div key='results' className='react-search__results'>
      <ResultsHeader
        resultText={
          <>
            {Drupal.formatPlural(
              total,
              '1 clinic',
              '@count clinics',
              {},
              { context: 'React search: Maternity and child health clinic result count' },
            )}
            {data?.addressName
              ? ` ${Drupal.t('using address', {}, { context: 'React search: Address result display' })} ${data?.addressName}`
              : ''}
          </>
        }
        actions={
          <TabList
            label={Drupal.t('Toggle between list and map view', {}, { context: 'Tab-list of Content list with count' })}
            selected={useMap ? 'map' : 'list'}
            onSelect={(value) => setUseMap(value === 'map')}
            tabs={[
              {
                value: 'list',
                id: 'maternity-clinic-search-results-tab-list',
                controls: 'hdbt-search--react__results--tabpanel',
                label: Drupal.t('View as a list', {}, { context: 'Content list with count list tab text' }),
              },
              {
                value: 'map',
                id: 'maternity-clinic-search-results-tab-map',
                controls: 'hdbt-search--react__results--tabpanel',
                label: Drupal.t('View in a map', {}, { context: 'Content list with count map tab text' }),
              },
            ]}
          />
        }
        actionsClass='hdbt-search--react__results--sort'
        ref={scrollTarget}
      />
      <div
        id='hdbt-search--react__results--tabpanel'
        role='tabpanel'
        aria-labelledby={`maternity-clinic-search-results-tab-${useMap ? 'map' : 'list'}`}
      >
        {useMap ? (
          <ResultsMap ids={mapIds} />
        ) : (
          <div ref={resultsListRef}>
            {results.map((hit: Result<MaternityAndChildHealthClinic>) => (
              <ResultCard key={hit._id} {...hit._source} />
            ))}
          </div>
        )}
        {showPagination && (
          <Pagination
            currentPage={page || 1}
            pages={5}
            totalPages={addLastPage ? pages + 1 : pages}
            updatePage={(e: SyntheticEvent, nextPage: number) => {
              e.preventDefault();
              updatePage(nextPage);
              onPageChange();
            }}
          />
        )}
      </div>
    </div>
  );
};

export default ResultsList;

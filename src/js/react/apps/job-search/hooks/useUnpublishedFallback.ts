import type { QueryDslQueryContainer, SearchRequest, SearchResponse } from '@elastic/elasticsearch/lib/api/types';
import { useAtomValue } from 'jotai';
import useSWR from 'swr';
import { pastResultsSize } from '@/react/common/constants/pastResultsSize';
import timeoutFetch from '@/react/common/helpers/TimeoutFetch';
import Global from '../enum/Global';
import IndexFields from '../enum/IndexFields';
import { getElasticUrlAtom } from '../store';
import type Job from '../types/Job';
import useQueryString from './useQueryString';

type UnpublishedJob = Pick<Job, 'title'>;

export type UnpublishedListings = {
  // All unpublished listings that match the search.
  total: number;
  // The titles of the most recent ones.
  titles: string[];
};

const useUnpublishedFallback = (enabled: boolean): UnpublishedListings => {
  const mainQueryString = useQueryString();
  const elasticUrl = useAtomValue(getElasticUrlAtom);
  const { index } = Global;

  const buildBody = (): string => {
    const parsed: SearchRequest = JSON.parse(mainQueryString);
    const bool = parsed.query?.bool;

    if (bool?.filter) {
      const filters: QueryDslQueryContainer[] = Array.isArray(bool.filter) ? bool.filter : [bool.filter];
      const statusIdx = filters.findIndex((filter) => filter?.term?.[IndexFields.STATUS] === true);

      if (statusIdx >= 0) {
        filters[statusIdx] = { term: { [IndexFields.STATUS]: false } };
      }

      bool.filter = filters;
    }

    return JSON.stringify({
      query: parsed.query,
      size: pastResultsSize.jobListings,
      _source: [IndexFields.TITLE, IndexFields.NID],
      track_total_hits: true,
      // The most recent first.
      sort: [{ [IndexFields.PUBLICATION_STARTS]: { order: 'desc' } }],
    });
  };

  const body = buildBody();

  const fetcher = async (): Promise<SearchResponse<UnpublishedJob>> => {
    const res = await timeoutFetch(`${elasticUrl}/${index}/_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return res.json();
  };

  const { data } = useSWR(enabled ? body : null, fetcher, { revalidateOnFocus: false });

  const hits = data?.hits;
  const total = typeof hits?.total === 'number' ? hits.total : (hits?.total?.value ?? 0);
  const titles = hits?.hits?.flatMap((hit) => hit._source?.title?.[0] ?? []) ?? [];

  return { total, titles };
};

export default useUnpublishedFallback;

import { useAtomValue } from 'jotai';
import useSWR from 'swr';
import timeoutFetch from '@/react/common/helpers/TimeoutFetch';
import getQueryString from '../helpers/GetQueryString';
import configurationsAtom from '../store';
import type SearchParams from '../types/SearchParams';

const UseQuery = (params: SearchParams) => {
  const { baseUrl, index } = useAtomValue(configurationsAtom);

  const fetcher = async () => {
    const { address } = params;

    if (!address) {
      return;
    }

    return timeoutFetch(`${baseUrl}/${index}/_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: getQueryString(address),
    }).then((res) => res.json());
  };

  const queryString = `_${Object.values(params).toString()}`;
  const { data, error, isLoading, isValidating } = useSWR(queryString, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });

  return { data, error, isLoading, isValidating, queryString };
};

export default UseQuery;

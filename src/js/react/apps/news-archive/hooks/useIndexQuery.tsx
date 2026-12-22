import { useAtomValue } from 'jotai';
import useSWR from 'swr';
import type { PublicConfiguration } from 'swr/_internal';
import timeoutFetch from '@/react/common/helpers/TimeoutFetch';
import Global from '../enum/Global';
import { getElasticUrlAtom } from '../store';

type useIndexQueryProps = {
  // Dev purposes only, use this to debug certain requests
  debug?: boolean;
  // Custom key for query, use if you dont want to use query as key
  key?: string;
  // Uses _mquery endpoint if true
  multi?: boolean;
  // Elastic query
  query: string;
} & Partial<PublicConfiguration>; // Allows passing SWR hook options

const useIndexQuery = ({ debug, query, multi, key, ...rest }: useIndexQueryProps) => {
  const url = useAtomValue(getElasticUrlAtom);

  const fetcher = () => {
    const index = Global.INDEX;
    const endpoint = multi ? '_msearch' : '_search';
    const contentType = multi ? 'application/x-ndjson' : 'application/json';

    if (debug) {
      console.warn('Executing request with props: ', { debug, query, multi });
    }

    return timeoutFetch(`${url}/${index}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: query,
    }).then((res) => res.json());
  };

  return useSWR(key || query, fetcher, { revalidateOnFocus: false, ...rest });
};

export default useIndexQuery;

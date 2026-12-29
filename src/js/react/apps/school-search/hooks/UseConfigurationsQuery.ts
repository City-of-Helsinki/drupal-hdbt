import useSWR from 'swr';
import timeoutFetch from '@/react/common/helpers/TimeoutFetch';
import AppSettings from '../enum/AppSettings';
import { AGGREGATIONS } from '../helpers/FeatureQuery';

const UseConfigurationsQuery = () => {
  const proxyUrl = drupalSettings?.helfi_react_search.elastic_proxy_url;
  const { index } = AppSettings;

  const body = JSON.stringify(AGGREGATIONS);

  const fetcher = async () => {
    const result = await timeoutFetch(`${proxyUrl}/${index}/_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });

    if (!result.ok) {
      throw new Error('Initialization failed.');
    }

    const data = await result.json();

    const { aggregations } = data;

    if (!aggregations) {
      return { aggs: {}, baseUrl: proxyUrl };
    }

    return { aggs: aggregations, baseUrl: proxyUrl };
  };

  const { data, error } = useSWR('configurations', fetcher, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
    revalidateOnReconnect: false,
    suspense: true,
  });

  return { data, error };
};

export default UseConfigurationsQuery;

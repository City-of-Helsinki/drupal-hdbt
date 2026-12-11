// Defined only in dev builds, see theme-builder/js.mjs.
declare const ELASTIC_DEV_URL: string | undefined;

/**
 * Get the Elasticsearch URL for the React searches.
 *
 * Set ELASTIC_DEV_URL when running a dev build to use another Elasticsearch,
 * e.g. one with test data.
 *
 * @param proxyUrl - The proxy URL to use otherwise. Defaults to the shared React search proxy.
 * @return {string} - The URL.
 */
export const getElasticUrl = (proxyUrl: string | undefined = drupalSettings?.helfi_react_search?.elastic_proxy_url) => {
  const devUrl = typeof ELASTIC_DEV_URL !== 'undefined' ? ELASTIC_DEV_URL : '';

  return devUrl || proxyUrl || '';
};

export default getElasticUrl;

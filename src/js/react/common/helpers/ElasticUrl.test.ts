import { afterEach, describe, expect, test, vi } from 'vitest';
import { getElasticUrl } from './ElasticUrl';

describe('getElasticUrl', () => {
  // Restore by hand: vi.unstubAllGlobals() would also drop the drupalSettings stub from setupTests.
  const originalSettings = drupalSettings;

  afterEach(() => {
    vi.stubGlobal('drupalSettings', originalSettings);
    delete (globalThis as { ELASTIC_DEV_URL?: string }).ELASTIC_DEV_URL;
  });

  const stubProxyUrl = (url: string) => {
    vi.stubGlobal('drupalSettings', { ...originalSettings, helfi_react_search: { elastic_proxy_url: url } });
  };

  test('uses the React search proxy by default', () => {
    stubProxyUrl('https://proxy.example');

    expect(getElasticUrl()).toBe('https://proxy.example');
  });

  test('uses the given proxy url', () => {
    expect(getElasticUrl('https://news.example')).toBe('https://news.example');
  });

  test('prefers ELASTIC_DEV_URL when it is set', () => {
    stubProxyUrl('https://proxy.example');
    vi.stubGlobal('ELASTIC_DEV_URL', 'http://localhost:9200');

    expect(getElasticUrl()).toBe('http://localhost:9200');
    expect(getElasticUrl('https://news.example')).toBe('http://localhost:9200');
  });

  test('ignores an empty ELASTIC_DEV_URL', () => {
    stubProxyUrl('https://proxy.example');
    vi.stubGlobal('ELASTIC_DEV_URL', '');

    expect(getElasticUrl()).toBe('https://proxy.example');
  });
});

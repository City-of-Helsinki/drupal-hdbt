import { afterEach, describe, expect, test, vi } from 'vitest';
import { getFetcher } from './Fetcher';

describe('getFetcher', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('posts the query to the index and returns the response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ hits: { hits: [] } })));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getFetcher('https://proxy.example')('{"size":0}')).resolves.toEqual({ hits: { hits: [] } });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://proxy.example/mobilenote_data/_search',
      expect.objectContaining({ method: 'POST', body: '{"size":0}' }),
    );
  });

  test('throws on an error response, also when the body is JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Bad Gateway' }), { status: 502 })),
    );

    await expect(getFetcher('https://proxy.example')('{}')).rejects.toThrow('status 502');
  });
});

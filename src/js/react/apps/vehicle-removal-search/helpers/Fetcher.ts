/**
 * Returns an SWR fetcher that posts the query body to the vehicle removal index.
 */
export const getFetcher =
  <ResponseType>(url?: string) =>
  async (body: string): Promise<ResponseType> => {
    const response = await fetch(`${url}/mobilenote_data/_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });

    // An error response would otherwise read as a search without results.
    if (!response.ok) {
      throw new Error(`Vehicle removal search failed with status ${response.status}`);
    }

    return response.json();
  };

import type { estypes } from '@elastic/elasticsearch';
import type { SearchState } from '../store';

type Selections = Pick<SearchState, 'streets' | 'postalCodes' | 'parkingZones'>;

// Removals are shown until a day after valid_to.
export const ACTIVE_LIMIT = 'now-1d';

/**
 * Whether any filter is selected.
 */
export const hasSelections = ({ streets, postalCodes, parkingZones }: Selections): boolean =>
  streets.length > 0 || postalCodes.length > 0 || parkingZones.length > 0;

/**
 * Gets the queries for the selected filters. A result matches if it matches any of the filters.
 */
export const getSelectionQueries = ({
  streets,
  postalCodes,
  parkingZones,
}: Selections): estypes.QueryDslQueryContainer[] => {
  const should: estypes.QueryDslQueryContainer[] = [];

  if (streets.length) {
    should.push({ terms: { street_names: streets.flatMap((street) => street.value) } });
  }

  if (postalCodes.length) {
    should.push({ terms: { postal_codes: postalCodes.flatMap((postalCode) => postalCode.value) } });
  }

  if (parkingZones.length) {
    should.push({ terms: { parking_zone_names: parkingZones.flatMap((parkingZone) => parkingZone.value) } });
  }

  return should;
};

/**
 * Gets a query for removals that match the selected filters and the given valid_to range.
 */
export const getFilteredQuery = (
  selections: Selections,
  validTo: estypes.QueryDslDateRangeQuery,
): estypes.QueryDslQueryContainer => {
  const should = getSelectionQueries(selections);

  return {
    bool: {
      filter: [{ range: { valid_to: validTo } }],
      ...(should.length ? { should, minimum_should_match: 1 } : {}),
    },
  };
};

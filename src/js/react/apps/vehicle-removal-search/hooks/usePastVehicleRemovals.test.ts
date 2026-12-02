import type { Option } from 'hds-react';
import { describe, expect, test } from 'vitest';
import { pastResultsSize } from '@/react/common/constants/pastResultsSize';
import { getPastVehicleRemovalsQuery } from './usePastVehicleRemovals';

const option = (value: string) => ({ value, label: value }) as Option;

describe('getPastVehicleRemovalsQuery', () => {
  test('gets the latest ended removals with the selected filters', () => {
    const query = JSON.parse(
      getPastVehicleRemovalsQuery({
        streets: [option('Mannerheimintie')],
        postalCodes: [option('00100')],
        parkingZones: [],
        page: 3,
      }),
    );

    expect(query).toEqual({
      size: pastResultsSize.vehicleRemovals,
      _source: ['address'],
      track_total_hits: true,
      query: {
        bool: {
          filter: [{ range: { valid_to: { lt: 'now-1d' } } }],
          should: [{ terms: { street_names: ['Mannerheimintie'] } }, { terms: { postal_codes: ['00100'] } }],
          minimum_should_match: 1,
        },
      },
      sort: [{ valid_to: 'desc' }],
    });
  });
});

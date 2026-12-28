import type Aggregations from '../types/Aggregations';
import type { AggregationItem } from '../types/Aggregations';
import type OptionType from '../types/OptionType';
import { capitalize } from './helpers';

export default function getAggregationOptions(aggregations: Aggregations, indexKey: string, filterKey: string) {
  let options: OptionType[] = [];

  if (aggregations?.[indexKey]?.buckets) {
    let buckets: AggregationItem[] = [];

    // Get all aggs that are not the actual filter items.
    Object.keys(aggregations).forEach((key: string) => {
      if (key !== filterKey) {
        buckets = [...buckets, ...aggregations[key].buckets];
      }
    });

    options = aggregations[filterKey].buckets.map((bucket: AggregationItem) => {
      const label = `${capitalize(bucket.key)}`;
      return { label, value: bucket.key };
    });
  }

  return options;
}

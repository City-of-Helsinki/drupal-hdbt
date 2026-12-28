import type { estypes } from '@elastic/elasticsearch';

type BooleanQuery = {
  bool: {
    filter?: estypes.QueryDslQueryContainer[];
    must?: estypes.QueryDslQueryContainer[];
    should?: estypes.QueryDslQueryContainer[];
    minimum_should_match?: number;
  };
};

export default BooleanQuery;

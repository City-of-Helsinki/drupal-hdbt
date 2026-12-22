import type { estypes } from '@elastic/elasticsearch';
import type BooleanQuery from '@/types/BooleanQuery';
import AppSettings from '../enum/AppSettings';
import IndexFields from '../enum/IndexFields';
import type SearchParams from '../types/SearchParams';

// Filter by current language
export const languageFilter: estypes.QueryDslQueryContainer = {
  term: { [`${IndexFields.LANGUAGE}`]: window.drupalSettings.path.currentLanguage || 'fi' },
};

const getCheckBoxFilters = (params: SearchParams) => {
  const languageKeys = ['finnish_education', 'swedish_education', 'english_education'];
  const gradeKeys = ['grades_1_6', 'grades_1_9', 'grades_7_9'];
  const query: estypes.QueryDslQueryContainer[] = [];

  [languageKeys, gradeKeys].forEach((keys) => {
    const hits: string[] = [];

    keys.forEach((key: string) => {
      if (params[key as keyof SearchParams]) {
        hits.push(key);
      }
    });

    if (hits.length) {
      query.push({
        bool: {
          minimum_should_match: 1,
          should: hits.map((hit) => ({ term: { [`additional_filters.${hit}`]: true } })),
        },
      });
    }
  });

  return query;
};

const getDropdownFilter = (filterValues: string[], indexField: string): estypes.QueryDslQueryContainer => ({
  bool: {
    minimum_should_match: 1,
    should: filterValues.map((ontologywordId) => ({ term: { [indexField]: ontologywordId } })),
  },
});

// Base aggregations
export const AGGREGATIONS = {
  aggs: {
    ontologywordIds: { terms: { field: 'ontologyword_ids', size: 100 } },
    ontologywordClarifications: { terms: { field: 'ontologyword_details_clarifications', size: 100 } },
  },
  query: { bool: { filter: [languageFilter] } },
};

const getQueryString = (params: SearchParams, page: number) => {
  const { size } = AppSettings;
  const { keyword, a1, a2, b1, b2, weighted_education, bilingual_education } = params;

  const query: BooleanQuery = {
    bool: { filter: [{ term: { search_api_language: drupalSettings.path.currentLanguage } }], must: [] },
  };

  if (keyword?.length) {
    query.bool.should = [
      { match_phrase_prefix: { name: { query: keyword, boost: 1.5 } } },
      { match: { name: { query: keyword } } },
      { wildcard: { name: { value: `*${keyword}*` } } },
      { term: { postal_code: keyword } },
    ];

    query.bool.minimum_should_match = 1;
  }

  const checkBoxFilters = getCheckBoxFilters(params);
  if (checkBoxFilters.length) {
    query.bool.must = [{ nested: { path: 'additional_filters', query: { bool: { must: checkBoxFilters } } } }];
  }

  const dropdownFilters: [string[] | undefined, string][] = [
    [a1, 'ontologyword_ids'],
    [a2, 'ontologyword_ids'],
    [b1, 'ontologyword_ids'],
    [b2, 'ontologyword_ids'],
    [weighted_education, 'ontologyword_details_clarifications'],
    [bilingual_education, 'ontologyword_ids'],
  ];

  dropdownFilters.forEach(([values, indexField]) => {
    if (values?.length) {
      query.bool.must?.push(getDropdownFilter(values, indexField));
    }
  });

  const sort: estypes.SortCombinations[] = [{ 'name.keyword': 'asc' }];

  if (keyword?.length) {
    sort.unshift({ _score: { order: 'desc' } });
  }

  return JSON.stringify({
    aggs: { ids: { terms: { field: 'id', size: 1000 } } },
    from: size * (page - 1),
    query,
    size,
    sort,
  });
};

export default getQueryString;

import { atom } from 'jotai';
import type { Aggregation, AggregationItem } from '@/types/Aggregation';
import ontologyDetailsIdsToLang from './enum/LanguageEducationMap';
import type { OntologyDetailLabels } from './types/OntologyDetailsMap';
import type OptionType from './types/OptionType';
import type SearchParams from './types/SearchParams';

type Configurations = {
  error: Error | null;
  aggs: { ontologywordIds?: Aggregation; ontologywordClarifications?: Aggregation };
  baseUrl: string;
};

export const configurationsAtom = atom<Configurations>({ error: null, aggs: {}, baseUrl: '' });
export const setConfigurationsAtom = atom(null, (_get, set, configurations: Configurations) => {
  set(configurationsAtom, configurations);
});

// Build options from the aggregation buckets that have a label in the given map.
const getLabelledOptions = (buckets: AggregationItem[] = [], labels: OntologyDetailLabels): OptionType[] =>
  buckets.flatMap(({ key }) => (labels[Number(key)] ? [{ label: labels[Number(key)], value: key }] : []));

export const a1Atom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordIds },
  } = await get(configurationsAtom);

  // A1 options.
  return error ? [] : getLabelledOptions(ontologywordIds?.buckets, ontologyDetailsIdsToLang.a1);
});
export const a1SelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const a2Atom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordIds },
  } = await get(configurationsAtom);

  // A2 options.
  return error ? [] : getLabelledOptions(ontologywordIds?.buckets, ontologyDetailsIdsToLang.a2);
});
export const a2SelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const b1Atom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordIds },
  } = await get(configurationsAtom);

  // B1 options.
  return error ? [] : getLabelledOptions(ontologywordIds?.buckets, ontologyDetailsIdsToLang.b1);
});
export const b1SelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const b2Atom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordIds },
  } = await get(configurationsAtom);

  // B2 options.
  return error ? [] : getLabelledOptions(ontologywordIds?.buckets, ontologyDetailsIdsToLang.b2);
});
export const b2SelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const weightedEducationAtom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordClarifications },
  } = await get(configurationsAtom);

  if (error) {
    return [];
  }

  // Weighted options.
  return (ontologywordClarifications?.buckets ?? []).map(({ key }): OptionType => ({ label: key, value: key }));
});
export const weightedEducationSelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const bilingualEducationAtom = atom(async (get) => {
  const {
    error,
    aggs: { ontologywordIds },
  } = await get(configurationsAtom);

  if (error) {
    return [];
  }

  // Bilingual education options.
  return getLabelledOptions(ontologywordIds?.buckets, ontologyDetailsIdsToLang.bilingualEducation).reduce<OptionType[]>(
    (acc, option) => {
      // Deduplicate options.
      if (acc.some((item) => item.label === option.label)) {
        return acc;
      }

      // Combined keys.
      const id = Number(option.value);
      acc.push(id >= 149 && id <= 150 ? { ...option, value: '149,150' } : option);

      return acc;
    },
    [],
  );
});
export const bilingualEducationSelectionAtom = atom<OptionType[]>([] as OptionType[]);

export const paramsAtom = atom<SearchParams>({});
export const stagedParamsAtom = atom<SearchParams>({});
export const updateParamsAtom = atom(null, (_get, set, params: SearchParams) => {
  const urlSearchParams: { [key: string]: string } = {};
  Object.keys(params).forEach((key: string) => {
    if (key === 'query') {
      return;
    }

    urlSearchParams[key as string] = String(params[key as keyof SearchParams]);
  });
  const query = new URLSearchParams(urlSearchParams).toString();
  set(stagedParamsAtom, { ...params, query });
  set(paramsAtom, { ...params, query });
});

export const keywordAtom = atom<string | undefined>('');

export const addressErrorAtom = atom<boolean>(false);

// Reset both the search results and all form state (e.g. when switching search mode).
export const resetSearchAtom = atom(null, (_get, set) => {
  set(paramsAtom, {});
  set(stagedParamsAtom, {});
  set(keywordAtom, '');
  set(addressErrorAtom, false);
  set(a1SelectionAtom, []);
  set(a2SelectionAtom, []);
  set(b1SelectionAtom, []);
  set(b2SelectionAtom, []);
  set(weightedEducationSelectionAtom, []);
  set(bilingualEducationSelectionAtom, []);
});
